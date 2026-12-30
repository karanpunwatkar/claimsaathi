"use client";

import { Sparkles } from "lucide-react";
import type { AnalysisResult, VerdictCategory } from "@/types/claim";
import { VERDICT_EXPLANATIONS, VERDICT_LABELS } from "@/types/claim";
import { Badge, Card } from "@/components/ui/primitives";
import { CLAIM_FIELD_LABELS } from "@/lib/extractDetails";

const verdictBar: Record<VerdictCategory, string> = {
  LIKELY_JUSTIFIED: "bg-teal-600",
  QUESTIONABLE: "bg-amber-500",
  POTENTIALLY_UNFAIR: "bg-red-600",
  INSUFFICIENT_INFORMATION: "bg-slate-500",
};

function renderValue(value: unknown): string {
  if (value === undefined || value === null || value === "") return "";
  if (Array.isArray(value)) return value.join("; ");
  if (typeof value === "number") return String(value);
  return String(value);
}

export default function VerdictCard({ result }: { result: AnalysisResult }) {
  return (
    <Card className="overflow-hidden p-0">
      <div className={`h-1.5 w-full ${verdictBar[result.verdict]}`} aria-hidden />
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">ClaimSaathi analysis</p>
            <h1 className="mt-1 text-xl font-semibold text-brand-900 sm:text-2xl">
              {VERDICT_LABELS[result.verdict]}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{VERDICT_EXPLANATIONS[result.verdict]}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge tone={result.mode === "LIVE_AI" ? "teal" : "amber"}>
              <Sparkles className="h-3 w-3" aria-hidden />
              {result.mode === "LIVE_AI" ? "Live AI analysis" : "Demonstration analysis"}
            </Badge>
            <Badge tone="brand">Confidence: {result.confidence.toLowerCase()}</Badge>
            <span className="text-xs text-slate-500">Analysed on {result.analysisDate}</span>
          </div>
        </div>

        <dl className="mt-5 grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {CLAIM_FIELD_LABELS.map(({ key, label }) => {
            const value = renderValue((result.details as unknown as Record<string, unknown>)[key]);
            return (
              <div key={key} className="flex flex-col border-b border-slate-100 py-1.5">
                <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{label}</dt>
                <dd className={value ? "text-sm text-slate-800" : "text-sm italic text-slate-400"}>
                  {value || "Not stated in the letter"}
                </dd>
              </div>
            );
          })}
        </dl>
        <p className="mt-3 text-xs text-slate-500">Source analysed: {result.sourceLabel}</p>
      </div>
    </Card>
  );
}
