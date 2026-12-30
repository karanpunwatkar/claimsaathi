import { NextResponse } from "next/server";
import { isGeminiConfigured } from "@/lib/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    liveAi: isGeminiConfigured(),
    policySearchConfigured: Boolean(process.env.POLICY_SEARCH_API_KEY && process.env.POLICY_SEARCH_CX),
  });
}
