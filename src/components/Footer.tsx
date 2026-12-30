import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white print-hidden">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 md:grid-cols-3">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-brand-900">
            <ShieldCheck className="h-4 w-4" aria-hidden /> ClaimSaathi
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Understand your rejection. Know your rights. Take your next step. An independent
            demonstration project for health insurance customers in India.
          </p>
        </div>
        <div className="text-xs text-slate-600">
          <p className="font-medium text-slate-800">Useful official links</p>
          <ul className="mt-2 space-y-1">
            <li>
              <a className="hover:text-brand-700" href="https://bimabharosa.irdai.gov.in/" rel="noreferrer" target="_blank">
                IRDAI Bima Bharosa (grievances)
              </a>
            </li>
            <li>
              <a className="hover:text-brand-700" href="https://cioins.co.in/Procedure/Index" rel="noreferrer" target="_blank">
                Insurance Ombudsman procedure
              </a>
            </li>
            <li>
              <a className="hover:text-brand-700" href="https://irdai.gov.in/circulars" rel="noreferrer" target="_blank">
                IRDAI circulars
              </a>
            </li>
          </ul>
        </div>
        <div className="text-xs text-slate-600">
          <p className="font-medium text-slate-800">This project</p>
          <ul className="mt-2 space-y-1">
            <li>
              <Link className="hover:text-brand-700" href="/analyze">
                Analyse a rejected claim
              </Link>
            </li>
            <li>
              <Link className="hover:text-brand-700" href="/#about">
                About, privacy &amp; disclaimer
              </Link>
            </li>
            <li>Practice cases are synthetic; no real customer data is stored.</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100 px-4 py-4 text-center text-[11px] text-slate-500 sm:px-6">
        Informational assistance only — not legal advice, and never a guarantee of claim approval or rejection.
      </div>
    </footer>
  );
}
