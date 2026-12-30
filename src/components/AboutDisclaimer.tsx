import { Eye, Lock, RefreshCcw, TriangleAlert } from "lucide-react";
import { Badge, Card, SectionTitle } from "@/components/ui/primitives";

const PRIVACY_POINTS = [
  {
    icon: Lock,
    title: "Keys stay on the server",
    body: "The Gemini API key is read only from server-side environment variables and never ships to your browser.",
  },
  {
    icon: Eye,
    title: "No permanent document storage",
    body: "Letters are processed for this analysis only. Uploads are read in your browser, and no medical or policy document is stored by ClaimSaathi.",
  },
  {
    icon: RefreshCcw,
    title: "Reset whenever you like",
    body: "The results page has a one-click option to delete the current analysis from your browser session.",
  },
];

export default function AboutDisclaimer() {
  return (
    <div id="about" className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:px-6 md:grid-cols-2">
      <Card>
        <SectionTitle title="Privacy and safety" subtitle="What happens to your letter when you use ClaimSaathi." />
        <ul className="space-y-4">
          {PRIVACY_POINTS.map((point) => (
            <li key={point.title} className="flex gap-3">
              <point.icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden />
              <div>
                <p className="text-sm font-medium text-slate-800">{point.title}</p>
                <p className="text-sm leading-relaxed text-slate-600">{point.body}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">
          File handling: PDF/TXT uploads are limited to 5 MB and processed in your browser; only the extracted
          text you submit is sent to the analysis endpoint (and to Google&apos;s Gemini API when live analysis is
          enabled). Practice cases are synthetic letters seeded for demonstration.
        </p>
      </Card>

      <Card>
        <SectionTitle title="About and disclaimer" subtitle="What ClaimSaathi is, and what it is not." />
        <div className="flex flex-wrap gap-2">
          <Badge tone="brand">Independent project</Badge>
          <Badge tone="teal">No document storage</Badge>
          <Badge tone="amber">No outcome guarantees</Badge>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-slate-700">
          ClaimSaathi is an independent demonstration project that helps Indian health insurance customers
          understand rejection letters. It is not affiliated with, endorsed by, or connected to any insurer or
          insurance-education platform. It does not sell, recommend, or broker any insurance product.
        </p>
        <div className="mt-4 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden />
          <p className="text-xs leading-relaxed text-amber-900">
            ClaimSaathi provides informational assistance only. It is not legal advice and not a substitute for
            professional advice. It never guarantees claim approval and never asserts that a rejection is
            unlawful. Policy clauses and regulatory positions must be verified against the official wording and
            the applicable IRDAI texts before you rely on them.
          </p>
        </div>
      </Card>
    </div>
  );
}
