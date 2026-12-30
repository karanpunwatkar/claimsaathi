"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ClipboardPaste, Sparkles, TriangleAlert } from "lucide-react";
import LetterUploader from "@/components/LetterUploader";
import SampleCases from "@/components/SampleCases";
import { Badge, Card, SectionTitle } from "@/components/ui/primitives";
import { SAMPLE_CASES } from "@/lib/sampleCases";

const STAGES = [
  "Reading your rejection letter",
  "Extracting claim details",
  "Locating official policy wording",
  "Checking IRDAI protections and timelines",
  "Preparing your report and grievance message",
];

function AnalyzeWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const caseParam = searchParams.get("case");

  const caseSummaries = useMemo(
    () =>
      SAMPLE_CASES.map((c) => ({
        id: c.id,
        title: c.title,
        insurer: c.insurer,
        plan: c.plan,
        headline: c.headline,
      })),
    []
  );

  const [selectedSample, setSelectedSample] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [sourceLabel, setSourceLabel] = useState("Pasted rejection letter");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [liveAi, setLiveAi] = useState<boolean | null>(null);

  useEffect(() => {
    if (caseParam && SAMPLE_CASES.some((c) => c.id === caseParam)) {
      setSelectedSample(caseParam);
    }
  }, [caseParam]);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.liveAi === "boolean") setLiveAi(data.liveAi);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!busy) return;
    setStage(0);
    const timer = setInterval(() => {
      setStage((s) => (s + 1) % STAGES.length);
    }, 1600);
    return () => clearInterval(timer);
  }, [busy]);

  const onSampleSelect = useCallback((id: string) => {
    setSelectedSample(id);
    setText("");
    setSourceLabel(`Practice case: ${id}`);
  }, []);

  const onTextExtracted = useCallback((extracted: string, label: string) => {
    setSelectedSample(null);
    setText(extracted);
    setSourceLabel(label);
  }, []);

  async function analyse() {
    setError(null);
    const payload = selectedSample
      ? { sampleId: selectedSample }
      : { text, sourceLabel };
    if (!selectedSample && text.trim().length < 80) {
      setError(
        "Paste the rejection letter text (or upload its PDF/TXT), or choose a practice case. A few lines are enough to start."
      );
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok || !data?.result) {
        throw new Error(data?.error ?? "The analysis could not be completed. Please retry.");
      }
      sessionStorage.setItem("claimsaathi:result", JSON.stringify(data.result));
      router.push("/results");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold text-brand-900 sm:text-2xl">Claim analysis workspace</h1>
        <Badge tone={liveAi === true ? "teal" : liveAi === false ? "amber" : "neutral"}>
          <Sparkles className="h-3 w-3" aria-hidden />
          {liveAi === true
            ? "Live AI analysis enabled"
            : liveAi === false
              ? "Demonstration analysis (no API key)"
              : "Checking analysis mode…"}
        </Badge>
      </div>
      <p className="mt-2 text-sm text-slate-600">
        Provide the rejection letter in any of three ways. You never have to enter technical insurance
        details yourself.
      </p>

      <div className="mt-6 grid gap-6">
        <Card>
          <SectionTitle step="A" title="Upload the rejection letter" subtitle="PDF or TXT, processed in your browser." />
          <LetterUploader busy={busy} onTextExtracted={onTextExtracted} />
        </Card>

        <Card>
          <SectionTitle step="B" title="Paste the rejection letter text" subtitle="Copy the letter's contents here, including dates and the stated rejection reason." />
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ClipboardPaste className="h-3.5 w-3.5" aria-hidden />
            Character count: {text.length}
          </div>
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (selectedSample) setSelectedSample(null);
              setSourceLabel("Pasted rejection letter");
            }}
            rows={10}
            placeholder="Paste the full rejection letter text here…"
            className="mt-2 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
          />
        </Card>

        <Card>
          <SectionTitle step="C" title="Or pick a practice case" subtitle="Synthetic letters built for demonstration and testing." />
          <SampleCases cases={caseSummaries} selectedId={selectedSample} onSelect={onSampleSelect} />
        </Card>

        <Card>
          <SectionTitle step="D" title="Analyse the claim" subtitle="The full run typically finishes in well under five minutes." />
          {busy ? (
            <div className="mb-4 rounded-xl border border-brand-100 bg-brand-50 px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-medium text-brand-800">
                <span className="h-2 w-2 animate-pulse rounded-full bg-brand-700" aria-hidden />
                {STAGES[stage]}…
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-brand-100">
                <div
                  className="h-full rounded-full bg-brand-700 transition-all duration-500"
                  style={{ width: `${((stage + 1) / STAGES.length) * 100}%` }}
                />
              </div>
            </div>
          ) : null}
          {error ? (
            <div className="mb-4 flex gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>{error}</span>
            </div>
          ) : null}
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => void analyse()}
              disabled={busy}
              className="rounded-xl bg-brand-800 px-5 py-3 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {busy ? "Analysing…" : "Analyse Claim"}
            </button>
            <button
              type="button"
              onClick={() => {
                setText("");
                setSelectedSample(null);
                setError(null);
              }}
              disabled={busy}
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              Clear inputs
            </button>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-slate-500">
            Privacy: uploaded files are read locally in your browser; the analysis text is processed for this
            request only and not stored. See the{" "}
            <Link className="text-brand-700 underline" href="/#about">
              privacy and disclaimer
            </Link>{" "}
            section.
          </p>
        </Card>
      </div>
    </div>
  );
}

export default function AnalyzePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-10 text-sm text-slate-600">Loading workspace…</div>}>
      <AnalyzeWorkspace />
    </Suspense>
  );
}
