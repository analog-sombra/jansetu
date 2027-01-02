import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCampUser } from "@/actions/camp/_shared";

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  language: z.enum(["en", "hi", "pa"]).optional(),
});

export async function GET(request: Request) {
  const auth = await requireCampUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 403 });
  }

  const url = new URL(request.url);
  const query = querySchema.safeParse({
    lat: url.searchParams.get("lat"),
    lng: url.searchParams.get("lng"),
    language: url.searchParams.get("language") ?? undefined,
  });

  if (!query.success) {
    return NextResponse.json(
      { error: "Invalid latitude or longitude." },
      { status: 400 },
    );
  }

  const geocodeUrl = new URL(
    process.env.NOMINATIM_URL ?? "https://nominatim.openstreetmap.org/reverse",
  );
  geocodeUrl.searchParams.set("format", "jsonv2");
  geocodeUrl.searchParams.set("lat", String(query.data.lat));
  geocodeUrl.searchParams.set("lon", String(query.data.lng));
  geocodeUrl.searchParams.set("zoom", "18");
  geocodeUrl.searchParams.set("addressdetails", "1");
  geocodeUrl.searchParams.set(
    "accept-language",
    query.data.language ?? "en",
  );

  try {
    const response = await fetch(geocodeUrl, {
      headers: {
        "User-Agent":
          process.env.NOMINATIM_USER_AGENT ??
          "SevaMeSirsa/1.0 complaint-location-service",
      },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Reverse geocoding HTTP ${response.status}`);
    }

    const data = (await response.json()) as {
      display_name?: unknown;
      error?: unknown;
    };
    const address =
      typeof data.display_name === "string" ? data.display_name.trim() : "";

    if (!address) {
      return NextResponse.json(
        { address: null },
        { status: 200 },
      );
    }

    return NextResponse.json({ address: address.slice(0, 500) });
  } catch (error) {
    console.error("Reverse geocoding failed", error);
    return NextResponse.json(
      { address: null, error: "The address could not be detected from the current location." },
      { status: 502 },
    );
  }
}
