"use client";

import { useState } from "react";
import { ExternalLink, Search, ShieldQuestion } from "lucide-react";
import type { AnalysisResult, PolicySource, SourceStatus } from "@/types/claim";
import { Badge, Card, SectionTitle } from "@/components/ui/primitives";

const statusLabels: Record<SourceStatus, string> = {
  VERIFIED_OFFICIAL: "Verified official document",
  OFFICIAL_FOUND_UNVERIFIED: "Official document found - clause requires verification",
  UNVERIFIED: "Document not verified",
};

const statusTones: Record<SourceStatus, "teal" | "amber" | "red"> = {
  VERIFIED_OFFICIAL: "teal",
  OFFICIAL_FOUND_UNVERIFIED: "amber",
  UNVERIFIED: "red",
};

interface SearchResult {
  title: string;
  url: string;
  likelyOfficialDomain: boolean;
  note: string;
}

export default function PolicyEvidence({ result }: { result: AnalysisResult }) {
  const [query, setQuery] = useState(
    `${result.details.insurerName?.split(" Limited")[0] ?? ""} ${result.details.planName ?? ""} policy wording`.trim()
  );
  const [searching, setSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);
  const [searchHits, setSearchHits] = useState<SearchResult[] | null>(null);

  const policyDocs = result.policySources.filter(
    (s) => s.kind === "policy_wording" || s.kind === "product_page" || s.kind === "terms_listing"
  );

  async function search() {
    if (!query.trim()) return;
    setSearching(true);
    setSearchMessage(null);
    setSearchHits(null);
    try {
      const response = await fetch(`/api/policy-search?q=${encodeURIComponent(query)}`);
      const data = await response.json();
      setSearchMessage(data?.message ?? null);
      setSearchHits(Array.isArray(data?.searchResults) ? data.searchResults : []);
    } catch {
      setSearchMessage("The policy search could not be completed right now. Please retry.");
    } finally {
      setSearching(false);
    }
  }

  return (
    <Card>
      <SectionTitle
        title="Policy proof"
        subtitle="What could be located from official sources, and what still needs verification."
      />

      {policyDocs.length === 0 ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Official policy wording not verified. This assessment is preliminary. Use the search below or request
          the wording from the insurer directly.
        </p>
      ) : (
        <ul className="space-y-3">
          {policyDocs.map((source: PolicySource) => (
            <li key={source.url} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-medium text-brand-800 underline decoration-brand-200 hover:decoration-brand-600"
                >
                  {source.title}
                </a>
                <Badge tone={statusTones[source.status]}>{statusLabels[source.status]}</Badge>
              </div>
              {source.note ? <p className="mt-1 text-xs leading-relaxed text-slate-600">{source.note}</p> : null}
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-brand-700"
              >
                <ExternalLink className="h-3 w-3" aria-hidden /> Open source
              </a>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5 space-y-3">
        {result.policyExplanations.length ? (
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            How these clause families generally work (not quotations from your wording)
          </p>
        ) : null}
        {result.policyExplanations.map((explanation) => (
          <div key={explanation.topic} className="rounded-xl border border-slate-200 p-3">
            <p className="text-sm font-medium text-brand-900">{explanation.topic}</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">{explanation.generalExplanation}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <Badge tone="amber">
                <ShieldQuestion className="h-3 w-3" aria-hidden />
                Exact clause text not verified
              </Badge>
              <span>Clause number: not quoted (unverified)</span>
              <span>Page number: not quoted (unverified)</span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 rounded-xl border border-slate-200 bg-white p-3">
        <p className="text-sm font-medium text-brand-900">Search for official policy wording</p>
        <p className="mt-1 text-xs text-slate-600">
          Looks up additional plans beyond the registry through the optional search integration. Search results
          are leads only and are never treated as verified policy documents.
        </p>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
            placeholder="e.g. Star Health Family Optima policy wording"
          />
          <button
            type="button"
            onClick={() => void search()}
            disabled={searching}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-brand-300 bg-white px-3 py-2 text-sm font-medium text-brand-800 hover:bg-brand-50 disabled:opacity-60"
          >
            <Search className="h-3.5 w-3.5" aria-hidden />
            {searching ? "Searching…" : "Search"}
          </button>
        </div>
        {searchMessage ? (
          <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-700">
            {searchMessage}
          </p>
        ) : null}
        {searchHits && searchHits.length > 0 ? (
          <ul className="mt-2 space-y-2">
            {searchHits.map((hit) => (
              <li key={hit.url} className="rounded-lg border border-slate-200 p-2 text-xs">
                <a href={hit.url} target="_blank" rel="noreferrer" className="font-medium text-brand-800 underline">
                  {hit.title}
                </a>
                <p className="mt-1 text-slate-600">{hit.note}</p>
                <Badge tone={hit.likelyOfficialDomain ? "teal" : "amber"}>
                  {hit.likelyOfficialDomain ? "Official insurer domain" : "Non-official domain"}
                </Badge>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Card>
  );
}
