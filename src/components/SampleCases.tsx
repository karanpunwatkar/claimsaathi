"use client";

import { Badge } from "@/components/ui/primitives";

export interface SampleCaseSummary {
  id: string;
  title: string;
  insurer: string;
  plan: string;
  headline: string;
}

export default function SampleCases({
  cases,
  selectedId,
  onSelect,
}: {
  cases: SampleCaseSummary[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="grid gap-3">
      {cases.map((c) => {
        const selected = c.id === selectedId;
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onSelect(c.id)}
            aria-pressed={selected}
            className={`rounded-xl border p-4 text-left transition ${
              selected
                ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600"
                : "border-slate-200 bg-white hover:border-brand-300 hover:bg-brand-50/40"
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-brand-900">{c.title}</span>
              {selected ? <Badge tone="brand">Selected</Badge> : null}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {c.insurer.split(" Limited")[0]} · {c.plan} · synthetic practice letter
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{c.headline}</p>
          </button>
        );
      })}
      <p className="text-xs leading-relaxed text-slate-500">
        Practice cases are fictional letters written for this project. They run through exactly the same
        analysis workflow as a letter you paste or upload — no sample answer is hardcoded.
      </p>
    </div>
  );
}
