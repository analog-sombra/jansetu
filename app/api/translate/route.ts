import { NextResponse } from "next/server";
import { franc } from "franc-min";
import { getAuthSession } from "@/lib/auth/session";

type SupportedLanguage = "en" | "hi" | "pa";

const APP_TO_FRANC: Record<SupportedLanguage, string> = {
  en: "eng",
  hi: "hin",
  pa: "pan",
};

const APP_TO_MYMEMORY: Record<SupportedLanguage, string> = {
  en: "en-GB",
  hi: "hi-IN",
  pa: "pa-IN",
};

function isSupportedLanguage(value: unknown): value is SupportedLanguage {
  return value === "en" || value === "hi" || value === "pa";
}

function normalizeDetectedLanguage(
  code: string,
): SupportedLanguage | "unknown" {
  if (code === "eng") return "en";
  if (code === "hin") return "hi";
  if (code === "pan") return "pa";
  return "unknown";
}

function chunkText(input: string, maxLen = 450): string[] {
  if (input.length <= maxLen) return [input];

  const chunks: string[] = [];
  let remaining = input;

  while (remaining.length > 0) {
    if (remaining.length <= maxLen) {
      chunks.push(remaining);
      break;
    }

    let splitAt = maxLen;
    const boundarySearch = remaining
      .slice(0, maxLen)
      .search(/[\n.!?][^.!?\n]*$/);

    if (boundarySearch > 0) {
      splitAt = boundarySearch + 1;
    }

    chunks.push(remaining.slice(0, splitAt).trim());
    remaining = remaining.slice(splitAt).trim();
  }

  return chunks;
}

async function translateChunk(
  text: string,
  from: string,
  to: string,
): Promise<string> {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${from}|${to}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });

  if (!response.ok) {
    throw new Error(`MyMemory HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    responseStatus: number;
    responseData: { translatedText: string };
  };

  if (data.responseStatus !== 200) {
    throw new Error(`MyMemory status ${data.responseStatus}`);
  }

  return data.responseData.translatedText;
}

export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    text?: unknown;
    targetLanguage?: unknown;
  } | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const targetLanguage = body?.targetLanguage;

  if (!text) {
    return NextResponse.json({
      ok: true,
      translatedText: "",
      translated: false,
    });
  }

  if (!isSupportedLanguage(targetLanguage)) {
    return NextResponse.json(
      { error: "Invalid target language" },
      { status: 400 },
    );
  }

  const detectedFrancCode = franc(text.slice(0, 200), { minLength: 3 });
  const detectedLanguage = normalizeDetectedLanguage(detectedFrancCode);

  if (
    detectedFrancCode !== "und" &&
    detectedFrancCode === APP_TO_FRANC[targetLanguage]
  ) {
    return NextResponse.json({
      ok: true,
      translatedText: text,
      translated: false,
      detectedLanguage,
    });
  }

  const fromCode =
    APP_TO_MYMEMORY[detectedLanguage === "unknown" ? "en" : detectedLanguage];
  const toCode = APP_TO_MYMEMORY[targetLanguage];

  try {
    const translated: string[] = [];
    for (const chunk of chunkText(text)) {
      translated.push(await translateChunk(chunk, fromCode, toCode));
    }

    return NextResponse.json({
      ok: true,
      translatedText: translated.join(" "),
      translated: true,
      detectedLanguage,
    });
  } catch {
    return NextResponse.json({
      ok: true,
      translatedText: text,
      translated: false,
      detectedLanguage,
      error: "Translation service unavailable",
    });
  }
}
