/**
 * Deterministic extraction of claim details from rejection-letter text.
 *
 * This module deliberately does NOT invent values: every populated field must be
 * matched in the letter text itself. Anything not found is simply left undefined and
 * later surfaced to the customer as missing information.
 */

import type { ClaimDetails } from "@/types/claim";
import { findPlanInText } from "./policyLookup";

const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

const INSURER_NAMES = [
  "HDFC ERGO General Insurance Company Limited",
  "Care Health Insurance Company Limited",
  "Niva Bupa Health Insurance Company Limited",
  "Star Health and Allied Insurance Company Limited",
  "ICICI Lombard General Insurance Company Limited",
  "Bajaj Allianz General Insurance Company Limited",
  "Tata AIG General Insurance Company Limited",
  "The New India Assurance Company Limited",
  "Aditya Birla Health Insurance Company Limited",
  "Digit Life Insurance Company Limited",
  "Go Digit General Insurance Limited",
  "ManipalCigna Health Insurance Company Limited",
];

export function parseDate(value: string): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  const dmyWords = trimmed.match(/(\d{1,2})\s+(?:st|nd|rd|th)?\s*([A-Za-z]+)\s+(\d{4})/);
  if (dmyWords) {
    const monthIndex = MONTHS.findIndex((m) => dmyWords[2].toLowerCase().startsWith(m.slice(0, 3)));
    if (monthIndex >= 0) {
      const day = Number(dmyWords[1]);
      const year = Number(dmyWords[3]);
      const date = new Date(Date.UTC(year, monthIndex, day));
      return Number.isNaN(date.getTime()) ? null : date;
    }
  }
  const dmyNumeric = trimmed.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
  if (dmyNumeric) {
    const day = Number(dmyNumeric[1]);
    const month = Number(dmyNumeric[2]) - 1;
    let year = Number(dmyNumeric[3]);
    if (year < 100) year += 2000;
    const date = new Date(Date.UTC(year, month, day));
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const iso = trimmed.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const date = new Date(Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])));
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export function monthsBetween(from: Date, to: Date): number {
  const start = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate());
  const end = Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate());
  const dayDiff = (end - start) / (1000 * 60 * 60 * 24);
  return dayDiff / 30.4375;
}

function labelledValue(text: string, labels: string[], clean: boolean = false): string | undefined {
  for (const label of labels) {
    const pattern = new RegExp(`${label}\\s*[:\\-]\\s*([^\\n]{2,200})`, "i");
    const match = text.match(pattern);
    if (match) {
      let value = match[1].trim().replace(/\s{2,}/g, " ");
      // Keep labelled values readable: first sentence, no trailing prose.
      const sentence = value.split(/(?<=\.)\s/)[0];
      if (sentence && sentence.length >= 4) value = sentence;
      value = value.replace(/\s*[.;,]$/, "");
      if (clean) value = value.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s{2,}/g, " ").trim();
      if (value) return value;
    }
  }
  return undefined;
}

function findAllDates(text: string): { raw: string; date: Date }[] {
  const results: { raw: string; date: Date }[] = [];
  const regex = /(\d{1,2}\s+(?:st |nd |rd |th )?(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4})|(\d{4}-\d{2}-\d{2})/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const raw = match[0];
    const date = parseDate(raw);
    if (date && !results.some((r) => r.raw === raw)) {
      results.push({ raw, date });
    }
  }
  return results;
}

function datesInLine(line: string): { raw: string; date: Date }[] {
  return findAllDates(line);
}

function amountNormalisation(value?: string): string | undefined {
  if (!value) return value;
  const amount = value.match(/([\d,]+(?:\.\d+)?)/);
  return amount ? `Rs. ${amount[1]}` : value;
}

export function extractClaimDetails(text: string): ClaimDetails {
  const details: ClaimDetails = {};
  const normalized = text.replace(/\r/g, "");

  const insurer =
    labelledValue(normalized, ["insurer", "insurance company", "company name"]) ||
    INSURER_NAMES.find((name) => normalized.toLowerCase().includes(name.toLowerCase().slice(0, 18)));
  if (insurer) details.insurerName = insurer.trim();

  const customer = labelledValue(normalized, ["customer name", "insured name", "policyholder name", "name of insured", "name of the insured"]);
  if (customer) details.customerName = customer;

  const claimNumber = labelledValue(normalized, ["claim number", "claim no", "claim id"]);
  if (claimNumber) details.claimNumber = claimNumber;

  const policyNumber = labelledValue(normalized, ["policy number", "policy no", "policy id"]);
  if (policyNumber) details.policyNumber = policyNumber;

  const plan =
    labelledValue(normalized, ["plan"], true) ||
    (findPlanInText(normalized)?.planName ?? undefined);
  if (plan) details.planName = plan;

  const sumInsuredRaw = labelledValue(normalized, ["sum insured", "sum assured", "coverage amount"]);
  if (sumInsuredRaw) {
    details.sumInsured = amountNormalisation(sumInsuredRaw.replace(/\([^)]*\)/g, " ").replace(/\s{2,}/g, " ").trim());
    const lower = sumInsuredRaw.toLowerCase();
    if (lower.includes("unchanged") || lower.includes("no enhancement")) {
      details.sumInsuredChange = "Letter states the sum insured is unchanged (no enhancement taken).";
    } else if (lower.includes("increase") || lower.includes("enhanc")) {
      details.sumInsuredChange = "Letter indicates the sum insured was increased at some point.";
    }
  }

  const claimed = amountNormalisation(labelledValue(normalized, ["amount claimed", "claim amount", "claimed amount"]));
  if (claimed) details.claimedAmount = claimed;

  const diagnosis = labelledValue(normalized, ["diagnosis", "medical condition", "illness"], true);
  if (diagnosis) details.diagnosis = diagnosis;

  const treatment = labelledValue(normalized, ["treatment", "procedure", "surgery undergone"], true);
  if (treatment) details.treatment = treatment;

  const rejectionReason = labelledValue(normalized, ["reason for rejection", "reason for denial", "rejection reason", "denial reason", "reason for repudiation"]);
  if (rejectionReason) details.rejectionReason = rejectionReason;

  // Date roles: classify per line first (letters put each fact on its own line),
  // with regex fallbacks for letters pasted as one long line.
  const renewals: string[] = [];
  for (const line of normalized.split(/\n/)) {
    const lineDates = datesInLine(line);
    if (!lineDates.length) continue;

    if (/first policy|inception|commencement|policy start/i.test(line)) {
      details.policyInceptionDate = details.policyInceptionDate ?? formatDate(lineDates[0].date);
    } else if (/policy period|current policy period|valid from/i.test(line)) {
      details.policyPeriodFrom = details.policyPeriodFrom ?? formatDate(lineDates[0].date);
      if (lineDates[1]) {
        details.policyPeriodTo = details.policyPeriodTo ?? formatDate(lineDates[1].date);
      }
    } else if (/renew/i.test(line) && !/admitt|hospitalis|admission|discharge/i.test(line)) {
      lineDates.forEach((d) => renewals.push(formatDate(d.date)));
    } else if (/rejection letter|date of letter|denial letter|repudiation letter|letter date/i.test(line)) {
      details.rejectionDate = details.rejectionDate ?? formatDate(lineDates[0].date);
    } else if (/admitt|hospitalis|admission|discharge/i.test(line)) {
      details.hospitalisationFrom = details.hospitalisationFrom ?? formatDate(lineDates[0].date);
      if (lineDates[1]) {
        details.hospitalisationTo = details.hospitalisationTo ?? formatDate(lineDates[1].date);
      } else {
        // "discharged on X" lines carry the end date only.
        if (/discharg/i.test(line) && !/admitt|admitted/i.test(line)) {
          details.hospitalisationTo = details.hospitalisationTo ?? formatDate(lineDates[0].date);
        }
      }
    }
  }
  if (renewals.length) details.renewalDates = renewals;

  if (!details.hospitalisationFrom || !details.hospitalisationTo) {
    const periodMatch = normalized.match(
      /(?:admitted|hospitalis\w*)\D{0,80}?(\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4})\D{0,80}?(?:to|and|-)\D{0,80}?(\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4})/i
    );
    if (periodMatch) {
      const from = parseDate(periodMatch[1]);
      const to = parseDate(periodMatch[2]);
      if (from) details.hospitalisationFrom = details.hospitalisationFrom ?? formatDate(from);
      if (to) details.hospitalisationTo = details.hospitalisationTo ?? formatDate(to);
    }
  }

  // Policy period "from X to Y" sentence.
  const policyPeriod = normalized.match(
    /policy period\s*[:\\-]?\s*(\d{1,2}\s+\w+\s+\d{4})\s*(?:to|-|–)\s*(\d{1,2}\s+\w+\s+\d{4})/i
  );
  if (policyPeriod) {
    const from = parseDate(policyPeriod[1]);
    const to = parseDate(policyPeriod[2]);
    if (from) details.policyPeriodFrom = details.policyPeriodFrom ?? formatDate(from);
    if (to) details.policyPeriodTo = details.policyPeriodTo ?? formatDate(to);
  }

  // Waiting period.
  const waitingLabelled = labelledValue(normalized, ["waiting period mentioned", "waiting period"]);
  const waitingMatch = normalized.match(/waiting period of\s*(\d{1,2})\s*months?|(\d{1,2})[- ]month waiting period/i);
  const waitingMonths = waitingMatch
    ? Number(waitingMatch[1] ?? waitingMatch[2])
    : labelledWaiting(normalized);
  if (waitingMonths) details.waitingPeriodMonths = waitingMonths;
  if (waitingLabelled || waitingMonths) {
    details.waitingPeriodMentioned = waitingLabelled ?? `${waitingMonths} months`;
  }

  // Medical history / declarations.
  const medicalHistory = labelledValue(normalized, ["medical history", "pre-existing condition", "pre existing condition"], true);
  if (medicalHistory) details.medicalHistory = medicalHistory;
  const declaredMatch = normalized.match(/(diabetes[^\n.]{0,80}declared[^\n.]{0,80}|declared[^\n.]{0,120})/i);
  if (declaredMatch) details.declarationStatus = declaredMatch[0].trim();

  // Previous coverage & continuity.
  if (/no (?:previous|prior|other) health insurance/i.test(normalized)) {
    details.previousCoverage = "Letter states no health insurance was held before the first policy.";
  } else if (/no health insurance policy was held before/i.test(normalized)) {
    details.previousCoverage = "Letter states no health insurance policy was held before the first policy.";
  }
  if (/renewed continuously|continuous(?:ly)? (?:renewed|coverage)|without a break/i.test(normalized)) {
    details.coverageContinuity = "Letter states the policy has been renewed continuously without a break.";
  }
  if (/first policy|policy was a fresh|new policy/i.test(normalized) && !details.coverageContinuity) {
    details.coverageContinuity = details.coverageContinuity ?? "No continuity statement found in the letter.";
  }

  // Clauses cited by the insurer: keep only tokens that look like clause references.
  const clauses: string[] = [];
  const clauseRegex = /(?:clause|section|condition)\s+((?:\d+(?:\.[\dA-Za-z]+)*|[A-Z][A-Z0-9.\/()-]{1,24}))/g;
  let clauseMatch: RegExpExecArray | null;
  while ((clauseMatch = clauseRegex.exec(normalized)) !== null) {
    const value = clauseMatch[1].trim().replace(/[.,;)]$/, "");
    if (!value || value.length < 2) continue;
    if (!clauses.includes(value)) clauses.push(value);
  }
  if (clauses.length) details.citedClauses = clauses;

  const notes: string[] = [];
  const fraudMention = normalized.match(/fraud[^\n.]{0,120}/i);
  if (fraudMention) notes.push(`Fraud reference found in letter: "${fraudMention[0].trim()}"`);
  else notes.push("No allegation of established fraud appears in the rejection letter.");
  const panelMention = normalized.match(/medical panel[^\n.]{0,120}/i);
  if (panelMention) notes.push(`Insurer medical panel reference: "${panelMention[0].trim()}"`);
  details.insurerNotes = notes;

  return details;
}

function labelledWaiting(normalized: string): number | undefined {
  const m = normalized.match(/waiting period[^\n.]{0,60}?(\d{1,2})\s*months?/i);
  return m ? Number(m[1]) : undefined;
}


/** Fields the UI should always render, in display order, with labels. */
export const CLAIM_FIELD_LABELS: { key: keyof ClaimDetails; label: string }[] = [
  { key: "insurerName", label: "Insurer" },
  { key: "planName", label: "Health insurance plan" },
  { key: "customerName", label: "Customer name" },
  { key: "claimNumber", label: "Claim number" },
  { key: "policyNumber", label: "Policy number" },
  { key: "policyInceptionDate", label: "First policy start (inception)" },
  { key: "renewalDates", label: "Renewals mentioned" },
  { key: "policyPeriodFrom", label: "Current policy period from" },
  { key: "policyPeriodTo", label: "Current policy period to" },
  { key: "sumInsured", label: "Sum insured" },
  { key: "sumInsuredChange", label: "Sum insured change" },
  { key: "hospitalisationFrom", label: "Hospitalisation from" },
  { key: "hospitalisationTo", label: "Hospitalisation to" },
  { key: "diagnosis", label: "Diagnosis" },
  { key: "treatment", label: "Treatment" },
  { key: "claimedAmount", label: "Claimed amount" },
  { key: "rejectionReason", label: "Rejection reason" },
  { key: "rejectionDate", label: "Rejection letter date" },
  { key: "waitingPeriodMentioned", label: "Waiting period mentioned" },
  { key: "medicalHistory", label: "Medical history mentioned" },
  { key: "declarationStatus", label: "Declaration status" },
  { key: "previousCoverage", label: "Previous insurance coverage" },
  { key: "coverageContinuity", label: "Insurance continuity" },
  { key: "citedClauses", label: "Policy clauses cited by insurer" },
];
