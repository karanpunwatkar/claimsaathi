# ClaimSaathi

**Understand your rejection. Know your rights. Take your next step.**

ClaimSaathi is an AI-assisted web application for Indian health insurance customers whose
hospitalisation claims have been rejected. It reads a rejection letter (pasted text, PDF or TXT),
explains the insurer's stated ground in plain language, checks the ground against policy wording
sources and IRDAI protections (including the 60-month moratorium protection and waiting-period
arithmetic), lists what is missing, and prepares a step-by-step action plan plus a ready-to-send
grievance email.

This is an independent demonstration project. It is not affiliated with any insurer, regulator or
insurance-education platform, and it does not sell or recommend insurance.

## What it does

1. **Input** — paste the letter, upload a PDF/TXT (read in your browser with pdf.js), or open one of
   three built-in synthetic practice cases.
2. **Extraction** — a deterministic extractor pulls insurer, plan, claim/policy numbers, inception
   and renewal dates, sum insured, hospitalisation dates, diagnosis, treatment, claimed amount,
   stated rejection reason, waiting period mentioned, declarations, prior coverage and cited clause
   references. Anything absent is surfaced as missing information; nothing is invented.
3. **Policy discovery** — a registry of official policy-wording sources (HDFC ERGO Optima Secure,
   Care Supreme, Niva Bupa ReAssure 2.0) plus an optional search endpoint for other plans. Every
   source carries a confidence status: verified official document / official document found but
   clause unverified / document not verified.
4. **Regulatory checks** — computes moratorium engagement from actual dates, waiting-period
   arithmetic only when dates exist, and disclosure-ground analysis, with the established-fraud
   exception and sum-insured-enhancement caveat spelled out.
5. **Verdict** — one of `LIKELY_JUSTIFIED`, `QUESTIONABLE`, `POTENTIALLY_UNFAIR`,
   `INSUFFICIENT_INFORMATION`, always with a confidence level, plain-language reasoning, points for
   each side, missing information and "what could change this".
6. **Action plan + grievance email** — ordered steps (clause request, records to collect,
   grievance officer, Bima Bharosa, Insurance Ombudsman with its published conditions) and a polite
   email draft with copy / download / print actions.
7. **Evidence checklist** — tickable document list tailored to the rejection reason, kept in
   session storage only.

## Technology stack

- Next.js (App Router) with React and TypeScript
- Tailwind CSS, Lucide React icons
- Next.js API routes for analysis, policy search and mode configuration
- Google Gemini via server-side REST calls (no key in the browser; no extra SDK dependency)
- pdf.js (`pdfjs-dist`) with a worker served from `public/`
- No persistent storage in the MVP (Supabase is optional and unused by default)

## Project structure

```
src/
  app/
    page.tsx                    # homepage
    analyze/page.tsx             # workspace: upload / paste / sample cases
    results/page.tsx             # results dashboard
    api/analyze/route.ts         # analysis endpoint (live AI or demonstration mode)
    api/policy-search/route.ts  # policy wording discovery endpoint
    api/config/route.ts          # reports whether live AI is configured
  components/                    # Navbar, Hero, LetterUploader, SampleCases, VerdictCard,
                                 # PolicyEvidence, ActionPlan, GrievanceEmail,
                                 # EvidenceChecklist, AboutDisclaimer, Footer, ui/primitives
  lib/
    gemini.ts          # Gemini REST client with model fallbacks
    claimAnalyzer.ts   # analysis orchestrator (single pipeline for all input sources)
    extractDetails.ts # deterministic detail extraction from letter text
    policyLookup.ts    # policy wording registry and source statuses
    regulatoryChecks.ts# moratorium / waiting-period / disclosure checks
    actionPlan.ts      # action plan, checklist, grievance email, report builders
    documentParser.ts  # client-side PDF/TXT extraction
    sampleCases.ts     # three synthetic practice letters
  types/claim.ts       # shared types
```

## Installation

```bash
cd claimsaathi
npm install
```

## Environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | No | Enables live Gemini analysis. Without it the app runs demonstration analysis. |
| `GEMINI_MODEL` | No | Overrides the Gemini model; defaults to a fallback list. |
| `POLICY_SEARCH_API_KEY` / `POLICY_SEARCH_CX` | No | Enables Google Programmable Search in `/api/policy-search` for unregistered plans. |
| `SUPABASE_*` | No | Placeholder for optional future persistence; unused in the MVP. |

## Running locally

```bash
npm run dev
```

Open http://localhost:3000. For a production check:

```bash
npm run build
npm run start
```

## How to deploy on Vercel

1. Push this folder to a Git repository.
2. In Vercel, choose **New Project** and import the repository; the Next.js preset is detected
   automatically (no build settings changes are needed).
3. Add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`, `POLICY_SEARCH_API_KEY`,
   `POLICY_SEARCH_CX`) under **Settings → Environment Variables**.
4. Deploy. The navbar and the workspace show whether the deployment is in live AI or demonstration
   mode, and the analysis mode is repeated on every result.

## Demo mode explained

When `GEMINI_API_KEY` is absent (or a live call fails), the app does **not** show a canned sample
answer. It runs the same deterministic pipeline — extraction, registry lookup, regulatory checks,
verdict composition, action plan and email — and labels the output "Demonstration analysis".
The three practice cases flow through this identical pipeline; their expected outcomes were used
as reasoning checks during development, not as hardcoded results. Failures of the live call surface
as an on-screen notice with the option to retry from the workspace.

## Safety rules enforced by the implementation

- No clause numbers, page numbers or quotations are ever displayed as verified; the UI explicitly
  labels clause text as unverified until a human checks the official wording.
- No URLs other than the curated official-source list can be rendered from model output.
- No guarantees of approval, and no assertion that a rejection is unlawful.
- Diagnosis timing is never conflated with waiting-period completion.
- Letters are processed for the request only; uploads are parsed in the browser, no medical
  documents are stored, and a one-click delete removes the session analysis.

## Current MVP limitations (disclose these in any demo)

- Clause-level verification is not automated: policy wording PDFs are located and linked, but the
  exact clause text, clause numbers and page numbers must be verified manually before being relied
  upon. Results state this plainly.
- The policy registry covers three plans. Other plans rely on the optional search integration or on
  the insurer's own documents, and are labelled "official policy wording not verified".
- The moratorium analysis references IRDAI's Master Circular on Health Insurance Business dated
  29 May 2024 (ref IRDAI/HLT/CIR/PRO/84/5/2024) and its established-fraud exception, and flags the
  enhanced-sum-insured nuance; it does not quote the circular verbatim and asks you to read the
  circular before relying on it.
- Scanned/image-only PDFs cannot be read; paste the text instead (the UI says so).
- No persistence, accounts or claim tracking; each analysis lives in the browser session.
- Escalation timelines reflect published Ombudsman rules (one-year limit, one-month insurer reply
  condition) and IRDAI grievance norms; the UI directs users to confirm current limits on official
  pages.

## Verified source links used by the registry

- HDFC ERGO Optima Secure policy wording PDFs (insurer domains; clause text unverified)
- Care Supreme official product page and terms & conditions listing (insurer site; wording PDF to be
  downloaded manually)
- Niva Bupa ReAssure 2.0 policy wording PDF (official insurer domain)
- IRDAI circulars listing, Bima Bharosa portal, Council for Insurance Ombudsmen procedure page and
  Insurance Ombudsman Rules, 2017 (Rule 14)

Reachability of these links was checked during development (see `src/lib/policyLookup.ts` for the
per-source confidence notes).

## QA harness (optional, development only)

The `qa/` folder contains the headless checks used while testing this MVP:

```bash
node qa/genpdf.mjs         # writes qa/sample-letter.pdf + .txt fixtures
node qa/upload-parity.mjs  # runs the same pdf.js extraction path as the browser
                           # uploader, POSTs both payloads to /api/analyze on
                           # localhost:3000, and asserts PDF vs TXT parity
```

The parity script requires the dev or production server to be running locally.
These scripts are test fixtures only and are not part of the shipped application.

## How the styling is attached

- `src/app/layout.tsx` imports `src/app/globals.css`; the root layout wraps every route
  (homepage, `/analyze`, `/results`), so the stylesheet loads once for the whole app,
  including the client-rendered workspace and results dashboard.
- `globals.css` loads Tailwind's base/components/utilities layers and sets the light
  background, foreground colour, font stack (Geist via `next/font/local`) and print rules
  (`.print-hidden` hides buttons/nav when printing a report).
- `tailwind.config.ts` scans `src/app`, `src/components` and `src/pages`, and defines the
  custom `brand` navy palette plus the soft `shadow-card` used across all cards.
- Verified: the compiled CSS contains `.bg-brand-800`, `.shadow-card`, `.print-hidden`,
  `.text-brand-900` and responsive utilities, and every route links that same stylesheet.

## Running the frontend and backend

There is no separate backend process. Next.js serves the React frontend and the JSON API
routes from one server:

- Frontend pages: `/`, `/analyze`, `/results`.
- Backend endpoints (same server): `POST /api/analyze`, `GET /api/policy-search?q=`,
  `GET /api/config`.

Development:

```bash
cd claimsaathi
npm install
cp .env.example .env.local          # optional: add GEMINI_API_KEY for live AI mode
npm run dev                        # http://localhost:3000
```

Production-style run on your machine:

```bash
npm run build
npm run start                      # http://localhost:3000
```

Sanity checks after starting either mode:

- `curl http://localhost:3000/api/config` — shows `liveAi: true/false` (the mode badge in
  the navbar/homepage reflects the same value).
- `curl -X POST http://localhost:3000/api/analyze -H 'Content-Type: application/json' \
  -d '{"sampleId":"hdfc-optima-secure-moratorium"}'` — returns the full analysis JSON.
- Open `/analyze`, run all three practice cases, and paste a letter to confirm the UI flow.

## Deploying to Vercel

Option A - dashboard:

1. Push the `claimsaathi` folder to a Git repository (GitHub/GitLab/Bitbucket).
2. In Vercel choose **Add New → Project** and import the repo; the Next.js preset is
   detected (leave build command `next build`, output default).
3. Add environment variables under **Settings → Environment Variables**:
   `GEMINI_API_KEY` (required only for live AI mode), optional `GEMINI_MODEL`,
   `POLICY_SEARCH_API_KEY`, `POLICY_SEARCH_CX`.
4. Click **Deploy**, then verify the deployment URL: the navbar badge should show the mode,
   and `/api/config` should return `"liveAi": true` once the key is set.

Option B - CLI:

```bash
npm i -g vercel
cd claimsaathi
vercel login
vercel env add GEMINI_API_KEY production   # paste the key when prompted
vercel --prod
```

After either option, re-run the practice cases on the deployed URL and confirm the
analysis-mode label matches the environment you configured.
