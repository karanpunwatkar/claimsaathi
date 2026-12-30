"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

/**
 * Visible analysis-mode indicator for the homepage, matching the badges shown in the
 * navbar, the workspace and every result: Live AI analysis vs Demonstration analysis.
 */
export default function AnalysisModeBadge() {
  const [liveAi, setLiveAi] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data && typeof data.liveAi === "boolean") setLiveAi(data.liveAi);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const label =
    liveAi === true
      ? "Live AI analysis enabled on this deployment"
      : liveAi === false
        ? "Demonstration analysis - no Gemini API key configured"
        : "Checking this deployment's analysis mode…";
  const tone =
    liveAi === true
      ? "border-teal-200 bg-teal-50 text-teal-800"
      : liveAi === false
        ? "border-amber-200 bg-amber-50 text-amber-900"
        : "border-slate-200 bg-slate-100 text-slate-600";

  return (
    <p className={`mt-5 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${tone}`}>
      <Sparkles className="h-3.5 w-3.5" aria-hidden />
      {label}
    </p>
  );
}
