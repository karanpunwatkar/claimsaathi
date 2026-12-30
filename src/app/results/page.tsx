"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Download, Info, RotateCcw, Trash2, TriangleAlert } from "lucide-react";
import type { AnalysisResult } from "@/types/claim";
import VerdictCard from "@/components/VerdictCard";
import PolicyEvidence from "@/components/PolicyEvidence";
import ActionPlan from "@/components/ActionPlan";
import GrievanceEmail from "@/components/GrievanceEmail";
import EvidenceChecklist from "@/components/EvidenceChecklist";
import { Badge, Card, SectionTitle } from "@/components/ui/primitives";
import { buildReportText } from "@/lib/actionPlan";

const applicableTone = {
  YES: "teal",
  NO: "neutral",
  UNKNOWN: "amber",
  PARTIAL: "amber",
} as const;

export default function ResultsPage() {
  const router = useRouter();
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem("claimsaathi:result");
      if (stored) setResult(JSON.parse(stored) as AnalysisResult);
    } catch {
      setResult(null);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready && !result) router.replace("/analyze");
  }, [ready, result, router]);

  function downloadReport() {
    if (!result) return;
    const blob = new Blob([buildReportText(result)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `claimsaathi-report-${result.id}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }

  function deleteAnalysis() {
    if (!result) return;
    sessionStorage.removeItem("claimsaathi:result");
    sessionStorage.removeItem(`claimsaathi:checklist:${result.id}`);
    router.replace("/analyze");
  }

  if (!ready) {
    return <div className="mx-auto max-w-4xl px-4 py-10 text-sm text-slate-600">Loading your analysis…</div>;
  }

  if (!result) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-sm text-slate-600 sm:px-6">
        No stored analysis was found in this session.{" "}
        <Link className="text-brand-700 underline" href="/analyze">
          Start a new analysis
        </Link>
        .
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 print-hidden">
        <h1 className="text-lg font-semibold text-brand-900">Your claim analysis</h1>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={downloadReport}
            className="inline-flex items-center gap-1 rounded-lg bg-brand-800 px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            <Download className="h-3.5 w-3.5" aria-hidden /> Download report
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Print
          </button>
          <button
            type="button"
            onClick={deleteAnalysis}
            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden /> Delete this analysis
          </button>
          <Link
            href="/analyze"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Analyse another letter
          </Link>
        </div>
      </div>

      <div className="grid gap-6">
        <VerdictCard result={result} />

        {result.notices.length ? (
          <Card className="border-amber-200 bg-amber-50/60">
            <div className="flex gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden />
              <ul className="space-y-1 text-sm text-amber-900">
                {result.notices.map((notice) => (
                  <li key={notice}>{notice}</li>
                ))}
              </ul>
            </div>
          </Card>
        ) : null}

        <Card>
          <SectionTitle step="1" title="What happened?" subtitle="A plain reading of the rejection letter." />
          <p className="text-sm leading-relaxed text-slate-800">{result.summary}</p>
        </Card>

        <Card>
          <SectionTitle step="2" title="Our assessment" subtitle="The verdict and the reasoning behind it." />
          <ul className="space-y-2">
            {result.assessment.map((line) => (
              <li key={line} className="flex gap-2 text-sm leading-relaxed text-slate-800">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-700" aria-hidden />
                {line}
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Regulatory checks</p>
            <ul className="mt-2 space-y-3">
              {result.regulatoryFindings.map((finding) => (
                <li key={finding.id} className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-brand-900">{finding.title}</p>
                    <Badge tone={applicableTone[finding.applicable]}>
                      {finding.applicable === "YES"
                        ? "Appears to apply"
                        : finding.applicable === "NO"
                          ? "Does not appear to apply"
                          : finding.applicable === "PARTIAL"
                            ? "Applies subject to evidence"
                            : "Cannot be determined yet"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">{finding.explanation}</p>
                  {finding.sources.length ? (
                    <p className="mt-2 text-xs text-slate-500">
                      Sources:{" "}
                      {finding.sources.map((s, i) => (
                        <span key={s.url}>
                          {i > 0 ? "; " : ""}
                          <a className="text-brand-700 underline" href={s.url} rel="noreferrer" target="_blank">
                            {s.title}
                          </a>
                        </span>
                      ))}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <PolicyEvidence result={result} />

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <SectionTitle step="4" title="What supports the insurer?" subtitle="Facts consistent with the rejection." />
            {result.supportsInsurer.length ? (
              <ul className="space-y-2">
                {result.supportsInsurer.map((point) => (
                  <li key={point} className="text-sm leading-relaxed text-slate-700">
                    • {point}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm italic text-slate-500">Nothing decisive was identified on these facts.</p>
            )}
          </Card>
          <Card>
            <SectionTitle step="5" title="What supports you?" subtitle="Facts that may contradict the rejection." />
            {result.supportsCustomer.length ? (
              <ul className="space-y-2">
                {result.supportsCustomer.map((point) => (
                  <li key={point} className="text-sm leading-relaxed text-slate-700">
                    • {point}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm italic text-slate-500">Nothing decisive was identified on these facts.</p>
            )}
          </Card>
        </div>

        <Card>
          <SectionTitle step="6" title="What information is missing?" subtitle="Records and answers that could change the picture." />
          {result.missingInformation.length ? (
            <ul className="space-y-2">
              {result.missingInformation.map((item) => (
                <li key={item} className="text-sm leading-relaxed text-slate-700">
                  • {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm italic text-slate-500">
              The letter covered the key facts; clause verification is still recommended.
            </p>
          )}
          {result.whatCouldChange.length ? (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">What could change the conclusion</p>
              <ul className="mt-2 space-y-1">
                {result.whatCouldChange.map((item) => (
                  <li key={item} className="text-sm leading-relaxed text-slate-700">
                    • {item}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>

        <ActionPlan result={result} />
        <GrievanceEmail result={result} />
        <EvidenceChecklist result={result} />

        <Card className="border-red-100 bg-red-50/50">
          <div className="flex gap-2">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden />
            <p className="text-sm leading-relaxed text-red-900">
              Section 9 — important disclaimer: ClaimSaathi provides informational assistance only. It is not
              legal advice and not a substitute for professional advice. It does not guarantee claim approval and
              does not assert that any rejection is unlawful. Verify policy clauses against the official wording
              and regulatory texts linked above before relying on them, and never suppress or misstate medical
              information in any communication with an insurer.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
