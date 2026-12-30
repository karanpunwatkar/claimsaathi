import { NextResponse } from "next/server";
import {
  findPlanInText,
  findRegistryEntry,
  findPlanByKeyLike,
} from "@/lib/policyLookup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface SearchHit {
  title: string;
  url: string;
  likelyOfficialDomain: boolean;
  note: string;
}

/**
 * Policy wording discovery endpoint.
 *
 * - Registered plans return their official sources immediately.
 * - Unregistered plans are searched through the optional Google Programmable Search
 *   integration (POLICY_SEARCH_API_KEY + POLICY_SEARCH_CX). Search results are NEVER
 *   presented as verified policy documents; they are leads that a human must open.
 * - Without search credentials we return an explicit fallback so the UI can say
 *   "manual verification required" instead of pretending to have found a wording.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = (url.searchParams.get("q") ?? "").trim();

  if (!query) {
    return NextResponse.json(
      { error: "Provide a plan or insurer name to search for, e.g. 'Star Health Family Optima policy wording'." },
      { status: 400 }
    );
  }

  const registryEntry =
    findPlanInText(query) ?? findRegistryEntry(query) ?? findPlanByKeyLike(query) ?? null;

  const registrySources = registryEntry ? registryEntry.sources : [];

  const apiKey = process.env.POLICY_SEARCH_API_KEY;
  const cx = process.env.POLICY_SEARCH_CX;
  if (!apiKey || !cx) {
    return NextResponse.json({
      mode: "FALLBACK",
      planMatched: Boolean(registryEntry),
      planLabel: registryEntry ? `${registryEntry.insurer} - ${registryEntry.planName}` : null,
      registryNotes: registryEntry ? registryEntry.notes : [],
      sources: registrySources,
      searchResults: [] as SearchHit[],
      message: registryEntry
        ? "Registry sources shown. No search API is configured, so no additional results can be offered; any clause must still be verified manually against the official wording."
        : "No search API is configured and this plan is not in ClaimSaathi's registry. Official policy wording not verified - this assessment would be preliminary. Request the wording from the insurer directly.",
    });
  }

  try {
    const searchUrl = new URL("https://www.googleapis.com/customsearch/v1");
    searchUrl.searchParams.set("key", apiKey);
    searchUrl.searchParams.set("cx", cx);
    searchUrl.searchParams.set("num", "6");
    searchUrl.searchParams.set(
      "q",
      `${query} policy wording filetype:pdf (site:hdfcergo.com OR site:careinsurance.com OR site:nivabupa.com OR site:starhealth.in OR site:icicilombard.com OR site:adityabirlacapital.com OR site:tataaig.com OR site:bajajallianz.com OR site:newindia.co.in OR site:godigit.com OR site:manipalcigna.com)`
    );
    const response = await fetch(searchUrl.toString(), { signal: AbortSignal.timeout(15000) });
    if (!response.ok) {
      throw new Error(`search HTTP ${response.status}`);
    }
    const payload = (await response.json()) as {
      items?: { title?: string; link?: string }[];
    };
    const hits: SearchHit[] = (payload.items ?? [])
      .filter((item) => typeof item.link === "string")
      .map((item) => ({
        title: item.title ?? item.link ?? "Untitled result",
        url: item.link as string,
        likelyOfficialDomain: /\.(hdfcergo|careinsurance|nivabupa|starhealth|icicilombard|adityabirlacapital|tataaig|bajajallianz|newindia|godigit|manipalcigna)\.(com|in)\//.test(
          item.link as string
        ),
        note: "Search result lead only. Open the document and confirm it is the insurer's official wording for your policy year before relying on it.",
      }));

    return NextResponse.json({
      mode: "SEARCH",
      planMatched: Boolean(registryEntry),
      planLabel: registryEntry ? `${registryEntry.insurer} - ${registryEntry.planName}` : null,
      registryNotes: registryEntry ? registryEntry.notes : [],
      sources: registrySources,
      searchResults: hits,
      message:
        "Search results are leads, not verified policy documents. ClaimSaathi does not treat any search hit as verified wording.",
    });
  } catch (err) {
    return NextResponse.json({
      mode: "FALLBACK",
      planMatched: Boolean(registryEntry),
      planLabel: registryEntry ? `${registryEntry.insurer} - ${registryEntry.planName}` : null,
      registryNotes: registryEntry ? registryEntry.notes : [],
      sources: registrySources,
      searchResults: [] as SearchHit[],
      message: `Search integration failed (${(err as Error).message}). Registry sources are shown where available; manual verification is required for anything else.`,
    });
  }
}

export async function POST(request: Request) {
  return GET(request);
}

export const revalidate = 0;
