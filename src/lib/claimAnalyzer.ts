/**
 * Claim analysis orchestrator.
 *
 * The same pipeline runs for every input source (pasted text, PDF/TXT extraction or a
 * practice case) and in both modes:
 *   1. deterministic detail extraction from the letter text,
 *   2. policy wording registry lookup,
 *   3. regulatory checks (moratorium, waiting periods, disclosure),
 *   4. verdict composition, missing-information surfacing,
 *   5. live Gemini reasoning when configured, merged on top of the deterministic base,
 *   6. action plan, checklist and grievance email built deterministically.
 *
 * Hard rules enforced here: no invented clauses, no invented URLs, no guaranteed outcomes.
 */

import type {
  AnalysisResult,
  ClaimDetails,
  ConfidenceLevel,
  VerdictCategory,
} from "@/types/claim";
import { extractClaimDetails, formatDate } from "./extractDetails";
import {
  findPlanInText,
  getPolicyEvidence,
  REGULATORY_SOURCES,
  type PolicyEvidenceResult,
} from "./policyLookup";
import { assessMoratorium, assessWaitingPeriod, runRegulatoryChecks } from "./regulatoryChecks";
import { buildActionPlan, buildChecklist, buildGrievanceEmail, regulatoryNotesForEmail } from "./actionPlan";
import { callGemini, isGeminiConfigured, type GeminiAnalysisResponse } from "./gemini";
import { getSampleCase } from "./sampleCases";

const VERDICTS: VerdictCategory[] = [
  "LIKELY_JUSTIFIED",
  "QUESTIONABLE",
  "POTENTIALLY_UNFAIR",
  "INSUFFICIENT_INFORMATION",
];
const CONFIDENCES: ConfidenceLevel[] = ["LOW", "MEDIUM", "HIGH"];

export interface AnalyzeInput {
  text?: string;
  sampleId?: string;
  sourceLabel?: string;
}

export interface AnalyzeOutcome {
  result: AnalysisResult;
}

export class AnalyzeValidationError extends Error {}

export async function analyzeClaim(input: AnalyzeInput): Promise<AnalyzeOutcome> {
  let letterText: string;
  let sourceLabel: string;

  if (input.sampleId) {
    const sample = getSampleCase(input.sampleId);
    if (!sample) throw new AnalyzeValidationError("Unknown practice case selected.");
    letterText = sample.letter;
    sourceLabel = `Practice case: ${sample.title} (${sample.insurer.split(" Limited")[0]} ${sample.plan}) - synthetic demonstration letter`;
  } else {
    letterText = (input.text ?? "").trim();
    sourceLabel = input.sourceLabel ?? "Pasted rejection letter";
    if (letterText.length < 80) {
      throw new AnalyzeValidationError(
        "Please paste more of the rejection letter (at least a few lines) so the analysis has something to work with."
      );
    }
    if (letterText.length > 60000) {
      letterText = letterText.slice(0, 60000);
    }
  }

  const baseDetails = extractClaimDetails(letterText);
  const planEntry = findPlanInText(letterText);
  const policyEvidence: PolicyEvidenceResult = getPolicyEvidence(planEntry, baseDetails.rejectionReason);
  const regulatoryFindings = runRegulatoryChecks(baseDetails);
  const moratorium = assessMoratorium(baseDetails);
  const waiting = assessWaitingPeriod(baseDetails);
  const deterministic = composeDeterministicVerdict(baseDetails, policyEvidence, moratorium, waiting);

  const notices: string[] = [];
  let mode: AnalysisResult["mode"] = "DEMO";
  let details = baseDetails;
  let verdict = deterministic.verdict;
  let confidence = deterministic.confidence;
  let summary = deterministic.summary;
  let insurerReasoning = deterministic.insurerReasoning;
  let assessment = deterministic.assessment;
  let supportsInsurer = deterministic.supportsInsurer;
  let supportsCustomer = deterministic.supportsCustomer;
  let missingInformation = deterministic.missingInformation;
  let whatCouldChange = deterministic.whatCouldChange;

  if (isGeminiConfigured()) {
    mode = "LIVE_AI";
    try {
      const ai = await callGemini(
        buildPrompt(letterText, baseDetails, policyEvidence, regulatoryFindings)
      );
      const merged = mergeAiResponse(ai, baseDetails, deterministic);
      details = merged.details;
      verdict = merged.verdict;
      confidence = merged.confidence;
      summary = merged.summary;
      insurerReasoning = merged.insurerReasoning;
      assessment = merged.assessment;
      supportsInsurer = merged.supportsInsurer;
      supportsCustomer = merged.supportsCustomer;
      missingInformation = merged.missingInformation;
      whatCouldChange = merged.whatCouldChange;
      notices.push("Live AI reasoning completed and merged with deterministic checks.");
    } catch (err) {
      mode = "DEMO";
      notices.push(
        `Live AI analysis was configured but could not be completed (${(err as Error).message}). A clearly labelled demonstration analysis is shown instead. You can retry from the analysis page.`
      );
    }
  } else {
    notices.push(
      "No Gemini API key is configured, so this is a clearly labelled demonstration analysis produced by ClaimSaathi's built-in rule-based workflow. It follows the same steps as the live pipeline but does not include generative reasoning."
    );
  }

  const policySources = [...policyEvidence.sources, ...REGULATORY_SOURCES];
  const actionPlan = buildActionPlan(details, verdict, missingInformation);
  const checklist = buildChecklist(details, verdict);
  const emailNotes = regulatoryNotesForEmail(details, verdict);
  const grievanceEmail = buildGrievanceEmail(details, verdict, emailNotes);

  const result: AnalysisResult = {
    id: `CS-${Date.now().toString(36).toUpperCase()}`,
    mode,
    analysisDate: formatDate(new Date()),
    sourceLabel,
    details,
    verdict,
    confidence,
    summary,
    insurerReasoning,
    assessment,
    policyExplanations: policyEvidence.explanations,
    policySources,
    regulatoryFindings,
    supportsInsurer,
    supportsCustomer,
    missingInformation,
    whatCouldChange,
    actionPlan,
    grievanceEmail,
    checklist,
    notices,
  };

  return { result };
}

interface DeterministicVerdict {
  verdict: VerdictCategory;
  confidence: ConfidenceLevel;
  summary: string;
  insurerReasoning: string;
  assessment: string[];
  supportsInsurer: string[];
  supportsCustomer: string[];
  missingInformation: string[];
  whatCouldChange: string[];
}

function composeDeterministicVerdict(
  details: ClaimDetails,
  evidence: PolicyEvidenceResult,
  moratorium: ReturnType<typeof assessMoratorium>,
  waiting: ReturnType<typeof assessWaitingPeriod>
): DeterministicVerdict {
  const reason = (details.rejectionReason ?? "").toLowerCase();
  const disclosureGround = /non-?disclosure|misrepresentation|proposal form|void ab initio/.test(reason);
  const waitingGround = /waiting period/.test(reason) || Boolean(details.waitingPeriodMonths);

  const supportsInsurer: string[] = [];
  const supportsCustomer: string[] = [];
  const missingInformation: string[] = [];
  const whatCouldChange: string[] = [];

  if (details.rejectionReason) {
    supportsInsurer.push(`The insurer states its ground clearly: "${details.rejectionReason}"`);
  } else {
    missingInformation.push("The rejection reason could not be read clearly from the letter text.");
  }
  if (details.citedClauses?.length) {
    supportsInsurer.push(
      `The letter cites policy references (${details.citedClauses.join(", ")}); these still need to be verified against the official wording.`
    );
  }
  if (!details.policyInceptionDate) {
    missingInformation.push(
      "The letter does not state the original policy inception date, so no waiting period or moratorium timeline can be computed."
    );
  }
  if (!details.coverageContinuity || details.coverageContinuity.includes("No continuity statement")) {
    missingInformation.push("A full renewal history is needed to establish continuous coverage.");
  }
  if (disclosureGround && !details.declarationStatus && !details.medicalHistory) {
    missingInformation.push(
      "The letter does not set out what was and was not declared in the proposal form; the proposal form itself is the key evidence."
    );
  }
  if (disclosureGround) {
    missingInformation.push(
      "The proposal form copy held by the insurer, and any medical-panel opinion it relies on, are needed to test the disclosure allegation."
    );
  }
  if (waitingGround && !details.previousCoverage) {
    missingInformation.push(
      "Prior-policy or portability records are needed to check whether waiting periods were already credited under earlier continuous cover."
    );
  }
  if (!details.hospitalisationFrom || !details.hospitalisationTo) {
    missingInformation.push("Hospitalisation admission and discharge dates could not be fully read from the letter.");
  }

  // Regulatory positioning.
  if (moratorium.finding.applicable === "YES" || moratorium.finding.applicable === "PARTIAL") {
    supportsCustomer.push(
      `More than 60 months of coverage appear to have elapsed before this claim${moratorium.continuousMonths ? ` (about ${Math.floor(moratorium.continuousMonths)} months from inception to hospitalisation)` : ""}, which engages the IRDAI moratorium protection for disclosures-based contestation unless the insurer establishes fraud.`
    );
    supportsCustomer.push(
      "The rejection letter does not allege established fraud, which is the main exception to the moratorium protection; ask the insurer to state any fraud basis expressly and with evidence."
    );
    whatCouldChange.push(
      "A documented break in renewal, an allegation of established fraud, or wording showing the contestability clause differs from the regulatory position would change this assessment."
    );
  }
  if (moratorium.finding.applicable === "NO" && disclosureGround && details.policyInceptionDate) {
    supportsInsurer.push(
      `Fewer than 60 months appear to have elapsed between inception (${details.policyInceptionDate}) and hospitalisation (${details.hospitalisationFrom ?? "unknown"}), so the moratorium protection does not appear available on the stated dates.`
    );
  }
  if (waiting.status === "UNKNOWN_INCEPTION") {
    missingInformation.push(
      "The insurer's waiting-period ground cannot be checked because the original inception date and the prior-coverage/portability history are missing."
    );
    whatCouldChange.push(
      "The original policy inception date plus renewal/portability records could show the waiting period has already been served - or confirm it has not."
    );
  }
  if (waiting.status === "INSIDE") {
    supportsInsurer.push(
      `The hospitalisation appears to fall within the waiting-period window the insurer invokes (${details.waitingPeriodMonths} months from inception to hospitalisation).`
    );
    whatCouldChange.push(
      "Verified wording showing the treated condition is NOT in the waiting-period list, or prior continuous cover that credits the waiting period, would change the outcome."
    );
  }
  if (waiting.status === "OUTSIDE") {
    supportsCustomer.push(
      "On the dates shown, the invoked waiting period appears to have already elapsed, which contradicts the rejection arithmetic unless the insurer relies on something else."
    );
  }
  if (details.declarationStatus && /declared/i.test(details.declarationStatus)) {
    supportsCustomer.push(
      `The letter itself records a declaration favourable to you: "${details.declarationStatus}". Preserve this statement.`
    );
  }
  if (details.sumInsuredChange?.toLowerCase().includes("unchanged")) {
    supportsCustomer.push(
      "The letter records that the sum insured is unchanged since inception, which keeps the claim within the cover the moratorium timeline has always applied to."
    );
  }
  if (!evidence.planMatched) {
    missingInformation.push(
      "The plan could not be matched to ClaimSaathi's policy registry, so no official wording link is shown; request the wording from the insurer."
    );
  } else if (evidence.overallStatus !== "VERIFIED_OFFICIAL") {
    missingInformation.push(
      "An official policy wording document was located for this plan, but the exact clause text has not been verified against it, so this assessment remains preliminary."
    );
  }
  whatCouldChange.push(
    "The insurer's written explanation with the exact clause text, dates and any fraud allegation could materially change every conclusion above."
  );

  // Verdict composition.
  let verdict: VerdictCategory = "INSUFFICIENT_INFORMATION";
  let confidence: ConfidenceLevel = "LOW";

  if (waitingGround && !details.policyInceptionDate) {
    verdict = "INSUFFICIENT_INFORMATION";
    confidence = "MEDIUM";
  } else if (waiting.status === "INSIDE" && waitingGround) {
    verdict = "LIKELY_JUSTIFIED";
    confidence = "MEDIUM";
  } else if (moratorium.finding.applicable === "YES" && disclosureGround) {
    verdict = evidence.planMatched && evidence.sources.some((s) => s.status === "VERIFIED_OFFICIAL")
      ? "POTENTIALLY_UNFAIR"
      : "QUESTIONABLE";
    confidence = evidence.planMatched ? "MEDIUM" : "LOW";
  } else if (moratorium.finding.applicable === "PARTIAL" && disclosureGround) {
    verdict = "QUESTIONABLE";
    confidence = "MEDIUM";
  } else if (waiting.status === "OUTSIDE") {
    verdict = "QUESTIONABLE";
    confidence = "MEDIUM";
  } else if (moratorium.finding.applicable === "NO" && disclosureGround && details.policyInceptionDate) {
    verdict = "LIKELY_JUSTIFIED";
    confidence = "LOW";
  }

  const summaryParts: string[] = [];
  if (details.insurerName) summaryParts.push(`${details.insurerName.split(" Limited")[0]} has rejected this health claim`);
  else summaryParts.push("An insurer has rejected this health claim");
  if (details.claimNumber) summaryParts.push(`(claim ${details.claimNumber})`);
  if (details.claimedAmount) summaryParts.push(`for ${details.claimedAmount}`);
  if (details.diagnosis) summaryParts.push(`relating to ${details.diagnosis}${details.treatment ? ` (${details.treatment})` : ""}`);
  if (details.hospitalisationFrom) {
    summaryParts.push(
      `treated during hospitalisation beginning ${details.hospitalisationFrom}${details.hospitalisationTo ? ` and ending ${details.hospitalisationTo}` : ""}`
    );
  }
  if (details.rejectionReason) {
    summaryParts.push(`The stated ground is: ${details.rejectionReason}`);
  }
  const summary = `${summaryParts.join(", ")}.`;

  const insurerReasoning = details.rejectionReason
    ? `The insurer's reasoning, as stated in the letter: "${details.rejectionReason}". ${
        details.citedClauses?.length
          ? `The letter refers to policy references (${details.citedClauses.join(", ")}) without reproducing the clause text.`
          : "The letter does not reproduce the clause text it relies on."
      } ClaimSaathi has not verified any clause quotation against the official wording, so treat the insurer's paraphrase as unverified.`
    : "The rejection reason could not be read clearly from the letter.";

  const assessment: string[] = [];
  assessment.push(
    `ClaimSaathi's verdict on the available facts is "${verdict.replace(/_/g, " ").toLowerCase()}" with ${confidence.toLowerCase()} confidence.`
  );
  if (verdict === "INSUFFICIENT_INFORMATION") {
    assessment.push(
      "The missing records listed below are not formalities: the same letter could support opposite conclusions once the inception date, renewal history and exact clause text are known."
    );
  }
  if (disclosureGround) {
    assessment.push(
      "Because the ground is disclosure-based, the decisive questions are how long the cover has run continuously, whether the moratorium protection engages, and whether the insurer alleges and can establish fraud."
    );
  }
  if (waitingGround) {
    assessment.push(
      "Because the ground is waiting-period-based, the decisive questions are which clause and month-count the verified wording imposes, from which inception date it runs, and whether prior continuous cover credits it."
    );
    assessment.push(
      "A diagnosis arising after the policy starts does not by itself defeat a disease-specific waiting period that applies to listed treatments; only the verified wording decides that."
    );
  }
  assessment.push(
    "No policy quotation is shown as verified in this report, so every conclusion above is preliminary until checked against the official wording."
  );

  return {
    verdict,
    confidence,
    summary,
    insurerReasoning,
    assessment,
    supportsInsurer: dedupe(supportsInsurer),
    supportsCustomer: dedupe(supportsCustomer),
    missingInformation: dedupe(missingInformation),
    whatCouldChange: dedupe(whatCouldChange),
  };
}

function dedupe(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

function buildPrompt(
  letterText: string,
  details: ClaimDetails,
  evidence: PolicyEvidenceResult,
  regulatoryFindings: AnalysisResult["regulatoryFindings"]
): string {
  const allowedUrls = [...evidence.sources.map((s) => s.url), ...REGULATORY_SOURCES.map((s) => s.url)];
  return [
    "You are ClaimSaathi's claims research assistant for Indian retail health insurance.",
    "Analyse the rejection letter below and return ONLY a JSON object (no markdown) with keys:",
    "details, verdict, confidence, summary, insurerReasoning, assessment, supportsInsurer, supportsCustomer, missingInformation, whatCouldChange.",
    "Rules you must obey:",
    "- verdict must be exactly one of LIKELY_JUSTIFIED, QUESTIONABLE, POTENTIALLY_UNFAIR, INSUFFICIENT_INFORMATION. Never force a verdict; use INSUFFICIENT_INFORMATION when facts are missing.",
    "- confidence must be LOW, MEDIUM or HIGH.",
    "- details must contain only fields found in the letter (insurerName, customerName, claimNumber, policyNumber, planName, policyInceptionDate, sumInsured, hospitalisationFrom, hospitalisationTo, diagnosis, treatment, claimedAmount, rejectionReason, waitingPeriodMentioned, medicalHistory, declarationStatus, previousCoverage, coverageContinuity). Omit anything not stated. Never invent values.",
    "- Do NOT cite clause numbers, page numbers, quotations, or URLs. Do not fabricate policy or regulatory text.",
    "- Distinguish confirmed facts from assumptions. Distinguish diagnosis dates from waiting-period completion.",
    "- Do not conclude a rejection is illegal, do not guarantee approval, and do not assume every rejection is unfair.",
    "- Keep summary under 120 words, plain Indian-English for a lay reader; assessment/supports/missing lists of short plain sentences.",
    "Deterministic data computed by ClaimSaathi (use it, do not contradict dates):",
    JSON.stringify({ extractedDetails: details, regulatoryFindings, policyRegistryNotes: evidence.registryNotes }),
    "Policy sources available (you may reference these by title only; never output other URLs):",
    JSON.stringify(evidence.sources.map((s) => ({ title: s.title, url: s.url, status: s.status }))),
    `Allowed URLs for reference: ${JSON.stringify(allowedUrls)}`,
    "Rejection letter text:",
    letterText.slice(0, 9000),
  ].join("\n\n");
}

function mergeAiResponse(
  ai: GeminiAnalysisResponse,
  baseDetails: ClaimDetails,
  deterministic: DeterministicVerdict
): DeterministicVerdict & { details: ClaimDetails } {
  const allowedUrls = new Set(REGULATORY_SOURCES.map((s) => s.url));
  const scrub = (value: string): string =>
    value
      .replace(/https?:\/\/\S+/g, (url) => (allowedUrls.has(url.replace(/[.,)]$/, "")) ? url : "[link removed: unverified source]"))
      .replace(/\s+/g, " ")
      .trim();

  const asList = (value: unknown, fallback: string[]): string[] => {
    if (!Array.isArray(value)) return fallback;
    const cleaned = value
      .filter((v): v is string => typeof v === "string")
      .map(scrub)
      .filter((s) => s.length > 3)
      .slice(0, 10);
    return cleaned.length ? cleaned : fallback;
  };
  const asText = (value: unknown, fallback: string): string =>
    typeof value === "string" && value.trim().length > 10 ? scrub(value) : fallback;

  const details: ClaimDetails = { ...baseDetails };
  if (ai.details && typeof ai.details === "object") {
    for (const [key, value] of Object.entries(ai.details)) {
      if (!(key in details)) continue;
      const existing = (details as unknown as Record<string, unknown>)[key];
      const usable =
        typeof value === "string" ? value.trim() : Array.isArray(value) ? value.filter((v) => typeof v === "string") : undefined;
      if (!usable || (Array.isArray(usable) && usable.length === 0)) continue;
      if (typeof existing === "undefined" || existing === null || existing === "") {
        (details as unknown as Record<string, unknown>)[key] = usable;
      }
    }
  }

  const verdict = VERDICTS.includes(ai.verdict as VerdictCategory)
    ? (ai.verdict as VerdictCategory)
    : deterministic.verdict;
  const confidence = CONFIDENCES.includes(ai.confidence as ConfidenceLevel)
    ? (ai.confidence as ConfidenceLevel)
    : deterministic.confidence;

  const mergedAssessment = asList(ai.assessment, deterministic.assessment);
  if (
    verdict === "INSUFFICIENT_INFORMATION" &&
    (deterministic.missingInformation.some((m) => /inception/i.test(m)) ||
      deterministic.verdict === "INSUFFICIENT_INFORMATION")
  ) {
    mergedAssessment.push(
      "Key timeline records are missing; the verdict remains constrained by that gap rather than by any conclusion about the clause."
    );
  }
  mergedAssessment.push(
    "Deterministic checks (moratorium and waiting-period arithmetic) computed by ClaimSaathi accompany this reasoning."
  );

  return {
    details,
    verdict,
    confidence,
    summary: asText(ai.summary, deterministic.summary),
    insurerReasoning: asText(ai.insurerReasoning, deterministic.insurerReasoning),
    assessment: mergedAssessment,
    supportsInsurer: asList(ai.supportsInsurer, deterministic.supportsInsurer),
    supportsCustomer: asList(ai.supportsCustomer, deterministic.supportsCustomer),
    missingInformation: asList(ai.missingInformation, deterministic.missingInformation),
    whatCouldChange: asList(ai.whatCouldChange, deterministic.whatCouldChange),
  };
}
