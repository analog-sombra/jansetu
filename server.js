const { createReadStream } = require("node:fs");
const { realpath, stat } = require("node:fs/promises");
const { createServer } = require("node:http");
const path = require("node:path");
const next = require("next");

const isDev = process.argv.includes("--dev");
process.env.NODE_ENV = isDev ? "development" : "production";

const hostname = process.env.HOST || "127.0.0.1";
const port = Number.parseInt(process.env.PORT || "4061", 10);
const uploadsRoot = path.resolve(process.cwd(), "public", "uploads");
const app = next({ dev: isDev, hostname, port });
const handle = app.getRequestHandler();

const contentTypes = {
  ".gif": "image/gif",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

function sendError(response, status, message) {
  response.writeHead(status, {
    "Cache-Control": "no-store",
    "Content-Type": "text/plain; charset=utf-8",
  });
  response.end(message);
}

async function serveUpload(request, response, pathname) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.setHeader("Allow", "GET, HEAD");
    sendError(response, 405, "Method not allowed");
    return;
  }

  let relativePath;
  try {
    relativePath = decodeURIComponent(pathname.slice("/uploads/".length));
  } catch {
    sendError(response, 400, "Invalid upload path");
    return;
  }

  if (!relativePath || relativePath.includes("\0")) {
    sendError(response, 404, "File not found");
    return;
  }

  const requestedPath = path.resolve(uploadsRoot, relativePath);
  if (
    requestedPath !== uploadsRoot &&
    !requestedPath.startsWith(`${uploadsRoot}${path.sep}`)
  ) {
    sendError(response, 403, "Forbidden");
    return;
  }

  try {
    const [resolvedRoot, resolvedPath] = await Promise.all([
      realpath(uploadsRoot),
      realpath(requestedPath),
    ]);

    if (
      resolvedPath !== resolvedRoot &&
      !resolvedPath.startsWith(`${resolvedRoot}${path.sep}`)
    ) {
      sendError(response, 403, "Forbidden");
      return;
    }

    const file = await stat(resolvedPath);
    if (!file.isFile()) {
      sendError(response, 404, "File not found");
      return;
    }

    const extension = path.extname(resolvedPath).toLowerCase();
    response.writeHead(200, {
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Content-Length": file.size,
      "Content-Type": contentTypes[extension] || "application/octet-stream",
      "Last-Modified": file.mtime.toUTCString(),
      "X-Content-Type-Options": "nosniff",
    });

    if (request.method === "HEAD") {
      response.end();
      return;
    }

    const stream = createReadStream(resolvedPath);
    stream.on("error", (error) => {
      console.error("[server] Failed to stream upload:", error);
      if (!response.headersSent) {
        sendError(response, 500, "Could not read file");
      } else {
        response.destroy(error);
      }
    });
    stream.pipe(response);
  } catch (error) {
    if (error && error.code === "ENOENT") {
      sendError(response, 404, "File not found");
      return;
    }

    sendError(response, 500, "Could not serve file");
  }
}

async function start() {
  await app.prepare();

  const server = createServer((request, response) => {
    const pathname = new URL(request.url || "/", "http://localhost").pathname;

    if (pathname.startsWith("/uploads/")) {
      void serveUpload(request, response, pathname);
      return;
    }

    void handle(request, response);
  });

  server.on("error", (error) => {
    console.error("[server] Server error:", error);
    process.exitCode = 1;
  });

  server.listen(port, hostname, () => {
    console.log(
      `> Server listening on http://${hostname}:${port} (${isDev ? "development" : "production"})`,
    );
  });
}

start().catch((error) => {
  console.error("[server] Failed to start:", error);
  process.exitCode = 1;
});
