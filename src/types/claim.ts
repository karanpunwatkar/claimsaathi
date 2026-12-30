/**
 * Shared types for ClaimSaathi claim analysis.
 * These types are consumed by both server-side analysis code and client UI.
 */

export type VerdictCategory =
  | "LIKELY_JUSTIFIED"
  | "QUESTIONABLE"
  | "POTENTIALLY_UNFAIR"
  | "INSUFFICIENT_INFORMATION";

export type ConfidenceLevel = "LOW" | "MEDIUM" | "HIGH";

export type AnalysisMode = "LIVE_AI" | "DEMO";

/**
 * How much we can trust a cited source.
 * VERIFIED_OFFICIAL            - official insurer/regulator document, reachable and identified.
 * OFFICIAL_FOUND_UNVERIFIED    - official source located, but the specific clause quotation still needs verification.
 * UNVERIFIED                   - no reliable source located.
 */
export type SourceStatus =
  | "VERIFIED_OFFICIAL"
  | "OFFICIAL_FOUND_UNVERIFIED"
  | "UNVERIFIED";

export const VERDICT_LABELS: Record<VerdictCategory, string> = {
  LIKELY_JUSTIFIED: "Likely justified",
  QUESTIONABLE: "Questionable",
  POTENTIALLY_UNFAIR: "Potentially unfair",
  INSUFFICIENT_INFORMATION: "Insufficient information",
};

export const VERDICT_EXPLANATIONS: Record<VerdictCategory, string> = {
  LIKELY_JUSTIFIED:
    "The rejection appears consistent with the stated policy clause and the available facts.",
  QUESTIONABLE:
    "There are facts or policy provisions that may contradict the insurer's stated reasoning.",
  POTENTIALLY_UNFAIR:
    "There appears to be a substantial inconsistency between the rejection and the applicable policy wording or regulatory protections.",
  INSUFFICIENT_INFORMATION:
    "There is not enough information to reach a responsible conclusion.",
};

export interface ClaimDetails {
  /** Values are stored as display strings exactly as found in the letter. */
  insurerName?: string;
  customerName?: string;
  claimNumber?: string;
  policyNumber?: string;
  planName?: string;
  /** Date of the FIRST policy (inception), not the latest renewal, when known. */
  policyInceptionDate?: string;
  /** ISO-ish display strings of renewal dates mentioned in the letter. */
  renewalDates?: string[];
  /** Current policy period, when only the latest period is stated. */
  policyPeriodFrom?: string;
  policyPeriodTo?: string;
  sumInsured?: string;
  /** Whether the letter indicates the sum insured increased / stayed unchanged. */
  sumInsuredChange?: string;
  hospitalisationFrom?: string;
  hospitalisationTo?: string;
  diagnosis?: string;
  treatment?: string;
  claimedAmount?: string;
  rejectionReason?: string;
  rejectionDate?: string;
  /** Waiting period mentioned by the insurer, normalised to months when parseable. */
  waitingPeriodMonths?: number;
  waitingPeriodMentioned?: string;
  medicalHistory?: string;
  /** Declaration status mentioned in the letter (e.g. diabetes declared since 2019). */
  declarationStatus?: string;
  previousCoverage?: string;
  coverageContinuity?: string;
  citedClauses?: string[];
  /** Extra insurer arguments quoted from the letter. */
  insurerNotes?: string[];
}

export interface PolicySource {
  title: string;
  url: string;
  kind: "policy_wording" | "product_page" | "terms_listing" | "regulation" | "portal" | "rules";
  status: SourceStatus;
  /** Where this URL was verified and what still needs manual checking. */
  note?: string;
  documentVersion?: string;
}

export interface PolicyExplanation {
  topic: string;
  /** Plain-language explanation of how this clause generally works. Always safe to show. */
  generalExplanation: string;
  /** Exact quotation from the policy document. Only present when actually verified. */
  exactQuote?: string | null;
  clauseNumber?: string | null;
  page?: string | null;
  status: SourceStatus;
}

export interface RegulatoryFinding {
  id: "moratorium" | "waiting_period" | "disclosure";
  title: string;
  /** YES / NO / UNKNOWN / PARTIAL - whether the protection or rule appears to engage on these facts. */
  applicable: "YES" | "NO" | "UNKNOWN" | "PARTIAL";
  explanation: string;
  supports: "insurer" | "customer" | "neutral";
  sources: PolicySource[];
}

export interface ActionStep {
  title: string;
  description: string;
  documents?: string[];
  link?: { label: string; url: string };
}

export interface ChecklistItem {
  id: string;
  label: string;
  why: string;
}

export interface GrievanceEmail {
  subject: string;
  body: string;
}

export interface AnalysisResult {
  id: string;
  mode: AnalysisMode;
  analysisDate: string;
  sourceLabel: string;
  details: ClaimDetails;
  verdict: VerdictCategory;
  confidence: ConfidenceLevel;
  /** Simple-language summary of what the rejection letter says. */
  summary: string;
  insurerReasoning: string;
  assessment: string[];
  policyExplanations: PolicyExplanation[];
  policySources: PolicySource[];
  regulatoryFindings: RegulatoryFinding[];
  supportsInsurer: string[];
  supportsCustomer: string[];
  missingInformation: string[];
  whatCouldChange: string[];
  actionPlan: ActionStep[];
  grievanceEmail: GrievanceEmail;
  checklist: ChecklistItem[];
  notices: string[];
}
