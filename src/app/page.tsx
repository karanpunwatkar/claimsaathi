import Link from "next/link";
import { ArrowRight, BookOpenCheck, Scale, Timer } from "lucide-react";
import Hero from "@/components/Hero";
import AboutDisclaimer from "@/components/AboutDisclaimer";
import { Badge, Card, SectionTitle } from "@/components/ui/primitives";
import { SAMPLE_CASES } from "@/lib/sampleCases";

const CAPABILITIES = [
  {
    icon: BookOpenCheck,
    title: "Policy wording, sourced",
    body: "Registered plans link to official insurer wording documents, with an honest source-confidence indicator for every citation.",
  },
  {
    icon: Scale,
    title: "Regulatory checks that respect facts",
    body: "The moratorium protection, waiting-period arithmetic and disclosure grounds are evaluated from the dates and statements actually present in your letter.",
  },
  {
    icon: Timer,
    title: "Escalation routes, not threats",
    body: "When escalation is warranted, you get the insurer grievance step, IRDAI's Bima Bharosa route, and the Insurance Ombudsman path with its conditions.",
  },
];

export default function Home() {
  return (
    <div>
      <Hero />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {CAPABILITIES.map((c) => (
            <Card key={c.title}>
              <c.icon className="h-5 w-5 text-brand-700" aria-hidden />
              <p className="mt-3 text-sm font-semibold text-brand-900">{c.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{c.body}</p>
            </Card>
          ))}
        </div>

        <Card className="mt-6">
          <SectionTitle
            title="Try it without uploading anything"
            subtitle="Three synthetic practice letters cover the situations reviewers ask about most."
          />
          <div className="grid gap-4 md:grid-cols-3">
            {SAMPLE_CASES.map((c) => (
              <div key={c.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <Badge tone="brand">{c.plan}</Badge>
                <p className="mt-2 text-sm font-medium text-brand-900">{c.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{c.headline}</p>
                <Link
                  href={`/analyze?case=${c.id}`}
                  className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-800"
                >
                  Open this case <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <AboutDisclaimer />
    </div>
  );
}
