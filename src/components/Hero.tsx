import Link from "next/link";
import { FileSearch, MessageSquareText, UploadCloud } from "lucide-react";
import AnalysisModeBadge from "./AnalysisModeBadge";

const STEPS = [
  {
    icon: UploadCloud,
    title: "1. Upload",
    body: "Paste the rejection letter or upload its PDF/TXT. Nothing is stored after your session.",
  },
  {
    icon: FileSearch,
    title: "2. Understand",
    body: "See the insurer's reason in plain language, the clause family involved, and the checks that matter.",
  },
  {
    icon: MessageSquareText,
    title: "3. Take action",
    body: "Follow a step-by-step plan and send a ready-to-use grievance email to the insurer.",
  },
];

export default function Hero() {
  return (
    <div className="bg-gradient-to-b from-white to-slate-50">
      <div className="mx-auto max-w-6xl px-4 pb-10 pt-12 sm:px-6 sm:pb-14 sm:pt-16">
        <p className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800">
          For health insurance customers in India
        </p>
        <h1 className="mt-4 max-w-3xl text-2xl font-semibold leading-tight text-brand-900 sm:text-4xl">
          Your health insurance claim was rejected. Let&apos;s understand why.
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-700 sm:text-base">
          ClaimSaathi reads your rejection letter, identifies the insurer&apos;s stated ground, checks it
          against policy wording sources and IRDAI protections such as the 60-month moratorium and
          waiting-period rules, and prepares your next steps — in under five minutes.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/analyze"
            className="rounded-xl bg-brand-800 px-5 py-3 text-center text-sm font-medium text-white hover:bg-brand-700"
          >
            Analyse My Rejected Claim
          </Link>
          <Link
            href="/analyze?case=hdfc-optima-secure-moratorium"
            className="rounded-xl border border-brand-200 bg-white px-5 py-3 text-center text-sm font-medium text-brand-800 hover:bg-brand-50"
          >
            Try a Sample Case
          </Link>
        </div>
        <AnalysisModeBadge />

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {STEPS.map((step) => (
            <div key={step.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <step.icon className="h-5 w-5 text-brand-700" aria-hidden />
              <p className="mt-3 text-sm font-semibold text-brand-900">{step.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{step.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
