"use client";

import { useEffect, useState } from "react";
import { CheckSquare, Square } from "lucide-react";
import type { AnalysisResult } from "@/types/claim";
import { Card, SectionTitle } from "@/components/ui/primitives";

export default function EvidenceChecklist({ result }: { result: AnalysisResult }) {
  const storageKey = `claimsaathi:checklist:${result.id}`;
  const [collected, setCollected] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) setCollected(JSON.parse(saved) as Record<string, boolean>);
    } catch {
      /* ignore malformed session data */
    }
  }, [storageKey]);

  function toggle(id: string) {
    setCollected((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        /* storage unavailable; keep in-memory state */
      }
      return next;
    });
  }

  const done = result.checklist.filter((item) => collected[item.id]).length;

  return (
    <Card>
      <SectionTitle
        title="Claim evidence checklist"
        subtitle={`Documents to collect for this rejection reason. Collected ${done} of ${result.checklist.length}.`}
      />
      <ul className="space-y-2">
        {result.checklist.map((item) => {
          const checked = Boolean(collected[item.id]);
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => toggle(item.id)}
                aria-pressed={checked}
                className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                  checked ? "border-teal-300 bg-teal-50" : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                {checked ? (
                  <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden />
                ) : (
                  <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                )}
                <span>
                  <span className={`block text-sm font-medium ${checked ? "text-teal-900" : "text-slate-800"}`}>
                    {item.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-600">{item.why}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-slate-500">
        Tick items as you collect them; progress is kept for this browser session only.
      </p>
    </Card>
  );
}
