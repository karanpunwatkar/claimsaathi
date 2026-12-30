"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HeartPulse, Menu, X } from "lucide-react";

export default function Navbar() {
  const [liveAi, setLiveAi] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);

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

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur print-hidden">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-800 text-white">
            <HeartPulse className="h-5 w-5" aria-hidden />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-brand-900">ClaimSaathi</span>
            <span className="block text-[11px] text-slate-500">Rejected-claim helper</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-slate-700 md:flex">
          <Link href="/" className="hover:text-brand-700">
            Home
          </Link>
          <Link href="/analyze" className="hover:text-brand-700">
            Analyse a claim
          </Link>
          <a href="/#about" className="hover:text-brand-700">
            About &amp; disclaimer
          </a>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
              liveAi === true
                ? "border-teal-200 bg-teal-50 text-teal-800"
                : liveAi === false
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-slate-200 bg-slate-100 text-slate-600"
            }`}
            title="Whether live Gemini analysis is configured on this deployment"
          >
            {liveAi === true ? "Live AI analysis" : liveAi === false ? "Demonstration analysis" : "Checking mode…"}
          </span>
          <Link
            href="/analyze"
            className="rounded-lg bg-brand-800 px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            Analyse my claim
          </Link>
        </nav>

        <button
          type="button"
          aria-label="Toggle navigation"
          className="rounded-lg border border-slate-200 p-2 text-slate-700 md:hidden"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-4 w-4" aria-hidden /> : <Menu className="h-4 w-4" aria-hidden />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-3 text-sm text-slate-700">
            <Link href="/" onClick={() => setOpen(false)}>
              Home
            </Link>
            <Link href="/analyze" onClick={() => setOpen(false)}>
              Analyse a claim
            </Link>
            <a href="/#about" onClick={() => setOpen(false)}>
              About &amp; disclaimer
            </a>
            <span className="text-[11px] text-slate-500">
              Mode: {liveAi === true ? "Live AI analysis" : "Demonstration analysis"}
            </span>
            <Link
              href="/analyze"
              onClick={() => setOpen(false)}
              className="rounded-lg bg-brand-800 px-3 py-2 text-center font-medium text-white"
            >
              Analyse my claim
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
