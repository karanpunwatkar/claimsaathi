/**
 * Regulatory analysis module.
 *
 * Evaluates, from the extracted claim facts alone:
 *  - the IRDAI moratorium protection (60 months of continuous coverage),
 *  - waiting-period arithmetic (only when the necessary dates exist),
 *  - disclosure/nondisclosure grounds.
 *
 * Design rules:
 *  - Never declare a rejection invalid automatically; report whether a protection
 *    appears to engage and what evidence would confirm or defeat it.
 *  - Never quote regulatory text we have not verified; cite documents instead.
 */

import type { ClaimDetails, RegulatoryFinding } from "@/types/claim";
import { REGULATORY_SOURCES } from "./policyLookup";

function regulationCitation(): RegulatoryFinding["sources"] {
  return REGULATORY_SOURCES.filter((s) => s.kind === "regulation");
}

export interface MoratoriumAssessment {
  finding: RegulatoryFinding;
  /** Months of continuous coverage as at hospitalisation, when computable. */
  continuousMonths?: number;
}

export function assessMoratorium(details: ClaimDetails): MoratoriumAssessment {
  const reason = (details.rejectionReason ?? "").toLowerCase();
  const disclosureGround = /non-?disclosure|misrepresentation|proposal form|void ab initio/.test(reason);
  const fraudAlleged = /fraud/.test(reason);

  const inception = details.policyInceptionDate;
  const hospitalisation = details.hospitalisationFrom;
  const continuousStatement = details.coverageContinuity?.toLowerCase().includes("continuously");

  if (!disclosureGround) {
    return {
      finding: {
        id: "moratorium",
        title: "IRDAI moratorium protection (60 months of continuous coverage)",
        applicable: "NO",
        explanation:
          "The moratorium protection addresses policy contestability on grounds of non-disclosure or misrepresentation. The letter's stated rejection ground is not such a ground, so this protection does not appear to be the decisive issue for this claim.",
        supports: "neutral",
        sources: regulationCitation(),
      },
    };
  }

  if (!inception || !hospitalisation) {
    return {
      finding: {
        id: "moratorium",
        title: "IRDAI moratorium protection (60 months of continuous coverage)",
        applicable: "UNKNOWN",
        explanation:
          "This rejection is put on disclosure grounds, so the moratorium protection is highly relevant - but the letter does not state when the first policy started, so we cannot compute completed continuous coverage. Obtain the original policy inception date and the full renewal history before drawing any conclusion.",
        supports: "neutral",
        sources: regulationCitation(),
      },
    };
  }

  const months = monthsElapsed(inception, hospitalisation);
  if (months < 60) {
    return {
      continuousMonths: months,
      finding: {
        id: "moratorium",
        title: "IRDAI moratorium protection (60 months of continuous coverage)",
        applicable: "NO",
        explanation: `From the first policy start (${inception}) to hospitalisation (${hospitalisation}), roughly ${Math.floor(months)} months of coverage are shown by the letter. That is less than 60 months, so the moratorium protection does not appear to be available on these facts; other policy grounds may still matter.`,
        supports: "insurer",
        sources: regulationCitation(),
      },
    };
  }

  const continuityUnknown = !continuousStatement;
  const fraudCaveat = fraudAlleged
    ? "The letter refers to fraud; the insurer bears the burden of establishing it, and an established-fraud exception can defeat the protection."
    : "No allegation of established fraud appears in the letter. If the insurer later establishes fraud, that exception can still defeat the protection.";
  const sumInsuredCaveat = details.sumInsuredChange?.toLowerCase().includes("unchanged")
    ? "The letter indicates the sum insured has remained unchanged, which removes one common complication (moratorium coverage and enhanced sum insured) from this case."
    : "If the sum insured was enhanced at any renewal, the insurer may argue the moratorium protection interacts with enhanced-cover portions; confirm the enhancement dates and amounts.";

  return {
    continuousMonths: months,
    finding: {
      id: "moratorium",
      title: "IRDAI moratorium protection (60 months of continuous coverage)",
      applicable: continuityUnknown ? "PARTIAL" : "YES",
      explanation: `From the first policy start (${inception}) to hospitalisation (${hospitalisation}), roughly ${Math.floor(months)} months of coverage are shown, i.e. more than 60 months. ${continuityUnknown ? "The letter does not expressly confirm uninterrupted renewal, so continuity must be proved with renewal records before the protection is treated as engaged." : "The letter states continuous renewal without a break."} ${sumInsuredCaveat} ${fraudCaveat} Verify the exact circular wording and the policy's own contestability clause before relying on this in a grievance.`,
      supports: "customer",
      sources: regulationCitation(),
    },
  };
}

export interface WaitingPeriodAssessment {
  finding: RegulatoryFinding;
  /** Months elapsed from inception to hospitalisation, when computable. */
  elapsedMonths?: number;
  status: "INSIDE" | "OUTSIDE" | "UNKNOWN_INCEPTION" | "UNKNOWN_PERIOD";
}

export function assessWaitingPeriod(details: ClaimDetails): WaitingPeriodAssessment {
  const waitingMonths = details.waitingPeriodMonths;
  const reason = (details.rejectionReason ?? "").toLowerCase();
  const waitingGround = /waiting period/.test(reason) || Boolean(waitingMonths);

  if (!waitingGround) {
    return {
      status: "UNKNOWN_PERIOD",
      finding: {
        id: "waiting_period",
        title: "Waiting-period arithmetic",
        applicable: "NO",
        explanation:
          "The letter does not put the rejection on a waiting-period ground, so waiting-period arithmetic is not decisive here.",
        supports: "neutral",
        sources: regulationCitation(),
      },
    };
  }

  if (!waitingMonths) {
    return {
      status: "UNKNOWN_PERIOD",
      finding: {
        id: "waiting_period",
        title: "Waiting-period arithmetic",
        applicable: "UNKNOWN",
        explanation:
          "A waiting period is relied on, but the letter does not state its length in months in a form we can read reliably. Ask the insurer for the exact clause and the month count it applied.",
        supports: "neutral",
        sources: regulationCitation(),
      },
    };
  }

  const inception = details.policyInceptionDate;
  const hospitalisation = details.hospitalisationFrom;

  if (!inception) {
    const renewalContext = details.policyPeriodFrom
      ? `Only the current policy period (from ${details.policyPeriodFrom}) is stated, and it is a renewal-year period. A waiting period never restarts at each renewal merely because the letter quotes the current policy period.`
      : "The letter does not state when the first policy began.";
    return {
      status: "UNKNOWN_INCEPTION",
      finding: {
        id: "waiting_period",
        title: `Waiting-period arithmetic (${waitingMonths} months invoked by the insurer)`,
        applicable: "UNKNOWN",
        explanation: `${renewalContext} Without the original inception date and the continuity/portability history, it is impossible to know whether the ${waitingMonths}-month waiting period has already been served under continuous cover, or is still running. Request the policy inception date, all renewal certificates, and any portability/credit-for-prior-cover records before concluding anything.`,
        supports: "neutral",
        sources: regulationCitation(),
      },
    };
  }

  if (!hospitalisation) {
    return {
      status: "UNKNOWN_INCEPTION",
      finding: {
        id: "waiting_period",
        title: `Waiting-period arithmetic (${waitingMonths} months invoked by the insurer)`,
        applicable: "UNKNOWN",
        explanation:
          "The first policy start is stated, but the hospitalisation dates could not be read from the letter, so the elapsed waiting time cannot be computed.",
        supports: "neutral",
        sources: regulationCitation(),
      },
    };
  }

  const months = monthsElapsed(inception, hospitalisation);
  const inside = months < waitingMonths;
  const declaredNote = details.declarationStatus
    ? "Note also that the letter itself records the underlying condition as declared in the proposal form; a declaration does not by itself restart a waiting period."
    : "";
  const diagnosisNote = /first diagnosed|diagnosed in august/i.test(
    `${details.diagnosis ?? ""} ${details.medicalHistory ?? ""}`
  )
    ? "The fact that the condition was diagnosed after the policy was purchased does not by itself remove a disease-specific waiting period that applies to listed treatments; the clause wording decides this."
    : "";

  return {
    elapsedMonths: months,
    status: inside ? "INSIDE" : "OUTSIDE",
    finding: {
      id: "waiting_period",
      title: `Waiting-period arithmetic (${waitingMonths} months invoked by the insurer)`,
      applicable: inside ? "YES" : "NO",
      explanation: `Measured from the first policy start (${inception}) to hospitalisation (${hospitalisation}), about ${Math.floor(months)} months had elapsed. That is ${inside ? "less" : "more"} than the ${waitingMonths} months the insurer says applies. ${inside ? "If the verified wording really imposes this waiting period on this treatment, and no prior continuous cover credits the waiting period, the rejection arithmetic appears internally consistent." : "On these dates the invoked waiting period appears to have already been served under continuous cover, which contradicts the rejection arithmetic unless the insurer relies on something else."} ${declaredNote} ${diagnosisNote} Verify the clause listing and the exact wording in the official policy document before relying on this.`,
      supports: inside ? "insurer" : "customer",
      sources: regulationCitation(),
    },
  };
}

export function assessDisclosure(details: ClaimDetails): RegulatoryFinding {
  const reason = (details.rejectionReason ?? "").toLowerCase();
  const disclosureGround = /non-?disclosure|misrepresentation|proposal form|void ab initio/.test(reason);
  const declared = /declared/.test(details.declarationStatus ?? "") && !/not declared/.test(details.declarationStatus ?? "");
  const declaredHistory = details.medicalHistory ?? "";

  return {
    id: "disclosure",
    title: "Non-disclosure analysis",
    applicable: disclosureGround ? "YES" : "NO",
    explanation: disclosureGround
      ? `The insurer's stated ground is a disclosure ground. Materiality of the undisclosed condition and the insurer's own underwriting conduct at inception can both matter; the burden and timelines depend on the policy wording and the applicable IRDAI protections. ${declared || declaredHistory ? "The letter itself contains statements about declarations or medical history, which you should preserve as evidence." : "The letter says little about what was or was not declared; the proposal form is the primary evidence."}`
      : "The rejection is not put on disclosure grounds, so no disclosure analysis is decisive here.",
    supports: "neutral",
    sources: regulationCitation(),
  };
}

export function runRegulatoryChecks(details: ClaimDetails): RegulatoryFinding[] {
  const moratorium = assessMoratorium(details).finding;
  const waiting = assessWaitingPeriod(details).finding;
  const disclosure = assessDisclosure(details);
  return [moratorium, waiting, disclosure];
}

function monthsElapsed(fromDisplay: string, toDisplay: string): number {
  const from = new Date(fromDisplay.replace(/(\d+)(st|nd|rd|th)/, "$1"));
  const to = new Date(toDisplay.replace(/(\d+)(st|nd|rd|th)/, "$1"));
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return Number.NaN;
  return (to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24) / 30.4375;
}
