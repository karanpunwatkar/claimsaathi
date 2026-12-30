"use client";

import { useState } from "react";
import { Check, Copy, Download, Printer } from "lucide-react";
import type { AnalysisResult } from "@/types/claim";
import { Card, SectionTitle } from "@/components/ui/primitives";

export default function GrievanceEmail({ result }: { result: AnalysisResult }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`Subject: ${result.grievanceEmail.subject}\n\n${result.grievanceEmail.body}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy the message below:", result.grievanceEmail.body);
    }
  }

  function download() {
    const content = `Subject: ${result.grievanceEmail.subject}\n\n${result.grievanceEmail.body}`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `claimsaathi-grievance-${result.id}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }

  return (
    <Card>
      <SectionTitle
        title="Ready-to-send grievance message"
        subtitle="Review it, fill the placeholders, and send it to the insurer's grievance redressal officer."
      />
      <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800">
        Subject: {result.grievanceEmail.subject}
      </p>
      <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-800 sm:text-sm">
        {result.grievanceEmail.body}
      </pre>
      <div className="mt-3 flex flex-wrap gap-2 print-hidden">
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex items-center gap-1 rounded-lg bg-brand-800 px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
          {copied ? "Copied" : "Copy message"}
        </button>
        <button
          type="button"
          onClick={download}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" aria-hidden /> Download TXT
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden /> Print email
        </button>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        The message avoids unsupported legal allegations and includes regulatory references only where the
        deterministic checks support them. Fill in the bracketed placeholders before sending.
      </p>
    </Card>
  );
}
