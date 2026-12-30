import { NextResponse } from "next/server";
import { analyzeClaim, AnalyzeValidationError } from "@/lib/claimAnalyzer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface AnalyzeBody {
  text?: unknown;
  sampleId?: unknown;
  sourceLabel?: unknown;
}

export async function POST(request: Request) {
  let body: AnalyzeBody;
  try {
    body = (await request.json()) as AnalyzeBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const text = typeof body.text === "string" ? body.text : undefined;
  const sampleId = typeof body.sampleId === "string" ? body.sampleId : undefined;
  const sourceLabel = typeof body.sourceLabel === "string" ? body.sourceLabel : undefined;

  if (!text && !sampleId) {
    return NextResponse.json(
      { error: "Nothing to analyse: paste the letter text, upload a PDF/TXT file, or pick a practice case." },
      { status: 400 }
    );
  }

  try {
    const { result } = await analyzeClaim({ text, sampleId, sourceLabel });
    return NextResponse.json({ result });
  } catch (err) {
    if (err instanceof AnalyzeValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("analyze route failure", (err as Error).message);
    return NextResponse.json(
      {
        error:
          "Something went wrong while analysing the letter. Please retry; if it keeps failing, use a practice case or paste the text directly.",
      },
      { status: 500 }
    );
  }
}
