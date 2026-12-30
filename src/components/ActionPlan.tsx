"use client";

import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import type { AnalysisResult } from "@/types/claim";
import { Card, SectionTitle } from "@/components/ui/primitives";

export default function ActionPlan({ result }: { result: AnalysisResult }) {
  return (
    <Card>
      <SectionTitle title="What should you do next?" subtitle="Follow these steps in order; each lists the documents to attach." />
      <ol className="space-y-4">
        {result.actionPlan.map((step, index) => (
          <li key={step.title} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
            <p className="text-sm font-semibold text-brand-900">
              {index + 1}. {step.title}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">{step.description}</p>
            {step.documents && step.documents.length ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <FileText className="h-3.5 w-3.5 text-slate-400" aria-hidden />
                {step.documents.map((doc) => (
                  <span key={doc} className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] text-slate-600">
                    {doc}
                  </span>
                ))}
              </div>
            ) : null}
            {step.link ? (
              <Link
                href={step.link.url}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-800"
              >
                {step.link.label} <ArrowRight className="h-3 w-3" aria-hidden />
              </Link>
            ) : null}
          </li>
        ))}
      </ol>
      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        Escalation timelines stated here are the published ones for the Insurance Ombudsman route (complaint
        within one year; after first complaining to the insurer and allowing it one month). Always confirm the
        currently applicable limits on the official council page before filing.
      </p>
    </Card>
  );
}
