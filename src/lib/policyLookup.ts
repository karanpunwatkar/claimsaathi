/**
 * Policy wording discovery service.
 *
 * MVP design decisions, kept deliberately conservative:
 *  - The registry stores only OFFICIAL insurer/regulator URLs that were located during
 *    research for this project (reachability checked on 30 Dec 2026 where possible).
 *  - We never fabricate clause numbers, page numbers or quotations. Clause-level detail is
 *    marked as requiring verification until a human verifies it against the official PDF.
 *  - Plans outside the registry can be searched via the optional /api/policy-search
 *    integration (Google Programmable Search). Search results are labelled unverified.
 */

import type { PolicySource, PolicyExplanation, SourceStatus } from "@/types/claim";

export interface PlanRegistryEntry {
  key: string;
  insurer: string;
  planName: string;
  /** Strings that may appear in a letter for this plan. */
  aliases: string[];
  wordingDocumentName: string;
  sources: PolicySource[];
  notes: string[];
}

const verifiedNote = (checkedOn: string) =>
  `Located from the insurer's official domain during ClaimSaathi research; URL reachable as of ${checkedOn}.`;

export const POLICY_RESEARCH_DATE = "30 December 2026";

export const POLICY_REGISTRY: Record<string, PlanRegistryEntry> = {
  "hdfc-ergo-optima-secure": {
    key: "hdfc-ergo-optima-secure",
    insurer: "HDFC ERGO General Insurance Company Limited",
    planName: "Optima Secure",
    aliases: ["optima secure", "my: optima secure", "hdfc ergo optima"],
    wordingDocumentName: "HDFC ERGO Optima Secure policy wording (PDF)",
    sources: [
      {
        title: "HDFC ERGO Optima Secure - policy wording (insurer document library)",
        url: "https://www.hdfcergo.com/docs/default-source/downloads/policy-wordings/health/optima-secure-revision-pw-old.pdf",
        kind: "policy_wording",
        status: "OFFICIAL_FOUND_UNVERIFIED",
        note: `${verifiedNote(POLICY_RESEARCH_DATE)} Clause references inside the PDF still require manual verification.`,
      },
      {
        title: "HDFC ERGO Optima Secure - policy wording (customer portal assets mirror)",
        url: "https://customer-portal-assets.hdfcergo.com/assets/v2/docs/default-source/downloads/policy-wordings/health/optima-secure-revision/optima-secure-revision-pw-647504209314.pdf",
        kind: "policy_wording",
        status: "OFFICIAL_FOUND_UNVERIFIED",
        note: `${verifiedNote(POLICY_RESEARCH_DATE)} Compare against the wording matching your own policy year before relying on it.`,
      },
    ],
    notes: [
      "HDFC ERGO publishes policy wordings per product revision; confirm that the PDF you open corresponds to the policy year and UIN printed on your own policy schedule.",
    ],
  },
  "care-supreme": {
    key: "care-supreme",
    insurer: "Care Health Insurance Company Limited",
    planName: "Care Supreme",
    aliases: ["care supreme", "care health supreme", "care supreme shine"],
    wordingDocumentName: "Care Supreme policy terms & conditions (insurer website)",
    sources: [
      {
        title: "Care Supreme - official product page (Care Health Insurance)",
        url: "https://www.careinsurance.com/product/care-supreme",
        kind: "product_page",
        status: "OFFICIAL_FOUND_UNVERIFIED",
        note: "Official insurer product page. Care Health's website blocks automated checks, so open it in a browser and download the policy wording listed for your policy year.",
      },
      {
        title: "Care Health Insurance - policy terms & conditions listing (current and withdrawn products)",
        url: "https://www.careinsurance.com/modified-or-withdrawn-product.html",
        kind: "terms_listing",
        status: "OFFICIAL_FOUND_UNVERIFIED",
        note: "Official insurer page listing Care Supreme policy terms & conditions documents; pick the version matching your policy period.",
      },
    ],
    notes: [
      "Care Health's site blocks automated fetching; the links above are official insurer pages located during research, but the exact wording PDF for your policy year must be downloaded manually.",
    ],
  },
  "niva-bupa-reassure-2": {
    key: "niva-bupa-reassure-2",
    insurer: "Niva Bupa Health Insurance Company Limited",
    planName: "ReAssure 2.0",
    aliases: ["reassure 2.0", "reassure 2", "niva bupa reassure"],
    wordingDocumentName: "Niva Bupa ReAssure 2.0 policy wording (PDF)",
    sources: [
      {
        title: "Niva Bupa ReAssure 2.0 - policy wording (official insurer PDF)",
        url: "https://www.nivabupa.com/content/dam/nivabupa/PDF/reassure-2-0/ReAssure%202.0%20-%20Policy%20Wording.pdf",
        kind: "policy_wording",
        status: "VERIFIED_OFFICIAL",
        note: `${verifiedNote(POLICY_RESEARCH_DATE)} The document itself is verified as an official insurer-hosted wording; individual clause quotations still require verification before being treated as exact.`,
      },
      {
        title: "Niva Bupa ReAssure - official product page",
        url: "https://www.nivabupa.com/family-health-insurance-plans/reassurev2-insurance.html",
        kind: "product_page",
        status: "OFFICIAL_FOUND_UNVERIFIED",
        note: `${verifiedNote(POLICY_RESEARCH_DATE)} Product page on the insurer's official domain.`,
      },
    ],
    notes: [
      "Niva Bupa wording PDFs are versioned by UIN; confirm the UIN printed on your policy schedule matches the downloaded wording.",
    ],
  },
};

export function findPlanInText(text: string): PlanRegistryEntry | null {
  const lower = text.toLowerCase();
  for (const entry of Object.values(POLICY_REGISTRY)) {
    if (entry.aliases.some((alias) => lower.includes(alias))) {
      return entry;
    }
  }
  return null;
}

export function findRegistryEntry(key: string): PlanRegistryEntry | null {
  return POLICY_REGISTRY[key] ?? null;
}

/** Loose key lookup for API callers that send plan identifiers or partial keys. */
export function findPlanByKeyLike(value: string): PlanRegistryEntry | null {
  const lower = value.toLowerCase();
  const entries = Object.values(POLICY_REGISTRY);
  return (
    entries.find((e) => e.key === lower) ??
    entries.find((e) => e.key.includes(lower) || lower.includes(e.key)) ??
    entries.find((e) => e.aliases.some((alias) => lower.includes(alias)) || lower.includes(e.planName.toLowerCase())) ??
    null
  );
}

export interface PolicyEvidenceResult {
  planMatched: boolean;
  planLabel: string;
  wordingDocumentName: string;
  overallStatus: SourceStatus;
  explanations: PolicyExplanation[];
  sources: PolicySource[];
  registryNotes: string[];
}

/**
 * General, verifiable-by-inspection explanations of how these clause families work in
 * Indian retail health policies. These are policy-family explanations, NOT quotations
 * from any specific wording; the UI separates them from exact clause text accordingly.
 */
function waitingPeriodExplanation(): PolicyExplanation {
  return {
    topic: "Waiting periods (including specified-disease waiting periods)",
    generalExplanation:
      "Retail health policies typically apply an initial waiting period measured from the start of the FIRST policy year, not from the latest renewal, and treat listed treatments such as hernia under a longer disease-specific waiting period. Renewals and ported policies normally retain waiting periods already served under continuous cover. Whether a waiting period applies to your claim depends on the exact wording and the coverage dates for your policy.",
    exactQuote: null,
    clauseNumber: null,
    page: null,
    status: "OFFICIAL_FOUND_UNVERIFIED",
  };
}

function disclosureExplanation(): PolicyExplanation {
  return {
    topic: "Non-disclosure / misrepresentation provisions",
    generalExplanation:
      "Insurers rely on proposal-form disclosure provisions to decline claims when a material condition existed before inception and was not declared. The policy wording, read with IRDAI protections, limits how long such grounds can be raised; the protection strength depends on continuous coverage completed and on whether fraud is established.",
    exactQuote: null,
    clauseNumber: null,
    page: null,
    status: "OFFICIAL_FOUND_UNVERIFIED",
  };
}

function pedExplanation(): PolicyExplanation {
  return {
    topic: "Pre-existing disease (PED) waiting periods",
    generalExplanation:
      "Policies commonly impose a waiting period (frequently 24 or 36 months) for declared pre-existing diseases and their complications, counted from the start of the first policy and normally carried forward across continuous renewals. A complication of an already declared condition does not restart a waiting period by itself; the exact wording and the coverage start date decide the outcome.",
    exactQuote: null,
    clauseNumber: null,
    page: null,
    status: "OFFICIAL_FOUND_UNVERIFIED",
  };
}

export function getPolicyEvidence(
  entry: PlanRegistryEntry | null,
  rejectionReason: string | undefined
): PolicyEvidenceResult {
  if (!entry) {
    return {
      planMatched: false,
      planLabel: "Plan not identified",
      wordingDocumentName: "Not located",
      overallStatus: "UNVERIFIED",
      explanations: [],
      sources: [],
      registryNotes: [
        "ClaimSaathi could not match the insurer and plan to a registered policy wording, so no official document link is shown.",
        "You can request the complete policy wording and the exact clause from the insurer; this assessment is preliminary.",
      ],
    };
  }

  const reason = (rejectionReason ?? "").toLowerCase();
  const explanations: PolicyExplanation[] = [waitingPeriodExplanation()];
  if (/non-?disclosure|misrepresentation|proposal form|void ab initio/.test(reason)) {
    explanations.push(disclosureExplanation());
  }
  if (/pre-?existing|complication|diabetes|ped/.test(reason)) {
    explanations.push(pedExplanation());
  }

  const hasVerifiedDocument = entry.sources.some((s) => s.status === "VERIFIED_OFFICIAL");

  return {
    planMatched: true,
    planLabel: `${entry.insurer} - ${entry.planName}`,
    wordingDocumentName: entry.wordingDocumentName,
    overallStatus: hasVerifiedDocument ? "OFFICIAL_FOUND_UNVERIFIED" : "OFFICIAL_FOUND_UNVERIFIED",
    explanations,
    sources: entry.sources,
    registryNotes: entry.notes,
  };
}

/** Regulatory and escalation sources shared across analyses. */
export const REGULATORY_SOURCES: PolicySource[] = [
  {
    title: "IRDAI - Master Circular on Health Insurance Business, ref IRDAI/HLT/CIR/PRO/84/5/2024 (29 May 2024)",
    url: "https://irdai.gov.in/circulars",
    kind: "regulation",
    status: "OFFICIAL_FOUND_UNVERIFIED",
    note: `Official IRDAI circulars listing; reachable as of ${POLICY_RESEARCH_DATE}. Open it and locate the 29 May 2024 master circular on health insurance business to read the moratorium text yourself.`,
  },
  {
    title: "IRDAI Master Circular on Health Insurance Business (hosted PDF copy for reference)",
    url: "https://caalley.com/irda24/Master_Circular_on_Health_Insurance_Business_29052024.pdf",
    kind: "regulation",
    status: "OFFICIAL_FOUND_UNVERIFIED",
    note: "Third-party hosted copy of the circular PDF; verify wording against IRDAI's own site before relying on it.",
  },
  {
    title: "Bima Bharosa - IRDAI's policyholder grievance portal",
    url: "https://bimabharosa.irdai.gov.in/",
    kind: "portal",
    status: "VERIFIED_OFFICIAL",
    note: `Official IRDAI portal for registering and tracking policyholder grievances; reachable as of ${POLICY_RESEARCH_DATE}.`,
  },
  {
    title: "Insurance Ombudsman - complaint procedure and offices (Council for Insurance Ombudsmen)",
    url: "https://cioins.co.in/Procedure/Index",
    kind: "rules",
    status: "OFFICIAL_FOUND_UNVERIFIED",
    note: `Official council page describing the complaint procedure; reachable as of ${POLICY_RESEARCH_DATE}. Confirm eligibility and current award limits here before filing.`,
  },
  {
    title: "Insurance Ombudsman Rules, 2017 - Rule 14 (time limits for complaints)",
    url: "https://indiankanoon.org/doc/137638811/",
    kind: "rules",
    status: "OFFICIAL_FOUND_UNVERIFIED",
    note: "Read Rule 14 for the one-year filing limit and the conditions that must first be met with the insurer.",
  },
];
