import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCampUser } from "@/actions/camp/_shared";
import prisma from "@/lib/prisma";

const requestSchema = z.object({
  transcript: z.string().trim().min(3).max(5000),
  language: z.enum(["en", "hi", "pa"]).optional(),
});

const analysisSchema = z.object({
  categoryId: z.number().int().nullable(),
  subcategoryId: z.number().int().nullable(),
  description: z.string().trim().min(1).max(1000),
  spokenAddress: z.string().trim().max(500).nullable(),
  affectedCitizensCount: z.number().int().positive().nullable(),
  confidence: z.object({
    category: z.number().min(0).max(1),
    subcategory: z.number().min(0).max(1),
  }),
});

function extractJson(text: string): unknown {
  const fencedMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch?.[1] ?? text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");

  if (start < 0 || end < start) {
    throw new Error("Claude returned no JSON object.");
  }

  return JSON.parse(candidate.slice(start, end + 1));
}

function getClaudeError(error: unknown): {
  status: number;
  message: string;
} {
  const status =
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof error.status === "number"
      ? error.status
      : 502;

  if (status === 401) {
    return {
      status: 503,
      message: "Claude API authentication failed. Check ANTHROPIC_API_KEY.",
    };
  }

  if (status === 404) {
    return {
      status: 503,
      message:
        "The configured Claude model is unavailable. Check ANTHROPIC_MODEL or remove it to use the app default.",
    };
  }

  if (status === 429) {
    return {
      status: 429,
      message:
        "Claude usage limit was reached. Check the Anthropic account quota or try again shortly.",
    };
  }

  if (status === 529) {
    return {
      status: 503,
      message: "Claude is temporarily overloaded. Please try again shortly.",
    };
  }

  return {
    status: 502,
    message:
      "Voice analysis is unavailable right now. Please try again or complete the form manually.",
  };
}

export async function POST(request: Request) {
  const auth = await requireCampUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 403 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Claude is not configured. Add ANTHROPIC_API_KEY to the server environment.",
      },
      { status: 503 },
    );
  }

  const input = requestSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    return NextResponse.json(
      { error: "Please provide a valid spoken complaint." },
      { status: 400 },
    );
  }

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      subcategories: {
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      },
    },
  });

  if (categories.length === 0) {
    return NextResponse.json(
      { error: "No complaint categories are configured." },
      { status: 503 },
    );
  }

  const directory = categories.map((category) => ({
    id: category.id,
    name: category.name,
    subcategories: category.subcategories.map((subcategory) => ({
      id: subcategory.id,
      name: subcategory.name,
    })),
  }));

  const anthropic = new Anthropic({ apiKey });
  const languageName =
    input.data.language === "hi"
      ? "Hindi"
      : input.data.language === "pa"
        ? "Punjabi"
        : "English";

  try {
    const response = await anthropic.messages.create({
      model: process.env.ANTHROPIC_MODEL ?? "claude-haiku-4-5",
      max_tokens: 900,
      system: [
        "You convert a citizen complaint spoken in English, Hindi, or Punjabi into structured form data.",
        "Use only categoryId and subcategoryId values from the supplied database directory.",
        "A subcategory must belong to the selected category.",
        "Do not invent an address, affected citizen count, location, coordinates, or details not present in the transcript.",
        "Preserve facts and produce a clear description in the requested language. Include a stated duration such as five days.",
        "Return null for uncertain fields and set low confidence rather than guessing.",
        "Return one JSON object only, with no markdown.",
      ].join("\n"),
      messages: [
        {
          role: "user",
          content: [
            `Requested output language: ${languageName}`,
            `Transcript: ${input.data.transcript}`,
            `Database category directory: ${JSON.stringify(directory)}`,
            [
              "Required JSON shape:",
              '{"categoryId": number|null, "subcategoryId": number|null, "description": string, "spokenAddress": string|null, "affectedCitizensCount": number|null, "confidence": {"category": number, "subcategory": number}}',
            ].join("\n"),
          ].join("\n\n"),
        },
      ],
    });

    const textBlock = response.content.find((block) => block.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      throw new Error("Claude returned no text response.");
    }

    const parsed = analysisSchema.safeParse(extractJson(textBlock.text));
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "Claude returned invalid complaint data. Please review the complaint manually.",
        },
        { status: 502 },
      );
    }

    const { categoryId, subcategoryId } = parsed.data;
    const category = categoryId
      ? categories.find((item) => item.id === categoryId)
      : undefined;
    const subcategory =
      category && subcategoryId
        ? category.subcategories.find((item) => item.id === subcategoryId)
        : undefined;

    return NextResponse.json({
      ...parsed.data,
      categoryId: category?.id ?? null,
      subcategoryId: subcategory?.id ?? null,
    });
  } catch (error) {
    const anthropicError = getClaudeError(error);

    return NextResponse.json(
      { error: anthropicError.message },
      { status: anthropicError.status },
    );
  }
}
