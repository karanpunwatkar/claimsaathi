/**
 * Deterministic builders for the customer-facing outputs:
 * action plan, evidence checklist, grievance email and printable report.
 *
 * These builders run identically in live-AI and demonstration modes so that the
 * citations, timelines and escalation routes shown to the customer never depend on
 * model generation.
 */

import type {
  ActionStep,
  AnalysisResult,
  ChecklistItem,
  ClaimDetails,
  VerdictCategory,
} from "@/types/claim";

const BIMA_BHAROSA_URL = "https://bimabharosa.irdai.gov.in/";
const OMBUDSMAN_PROCEDURE_URL = "https://cioins.co.in/Procedure/Index";

export function buildActionPlan(
  details: ClaimDetails,
  verdict: VerdictCategory,
  missingInformation: string[]
): ActionStep[] {
  const steps: ActionStep[] = [];
  const reason = (details.rejectionReason ?? "").toLowerCase();
  const disclosureGround = /non-?disclosure|misrepresentation|proposal form/.test(reason);

  steps.push({
    title: "Read the exact rejection reason and keep the letter safe",
    description:
      "Note the precise ground the insurer gives (non-disclosure, waiting period, exclusion, or something else) and the date of the letter. Everything you write to the insurer should respond to that exact ground.",
    documents: ["The insurer's rejection letter"],
  });

  steps.push({
    title: "Ask the insurer for the clause it applied, in writing",
    description:
      "Write back asking for (1) the exact clause number and full text from the policy wording relied on, (2) the calculation dates used, and (3) the name and UIN of the policy wording version. An insurer should be able to state the clause precisely; if it cannot, that is itself worth recording.",
    documents: ["Policy wording PDF", "Policy schedule with UIN"],
  });

  if (!details.policyInceptionDate || missingInformation.some((m) => /inception|renewal|continuous/i.test(m))) {
    steps.push({
      title: "Collect the original policy and every renewal record",
      description:
        "Gather the first policy schedule, each renewal certificate/premium receipt, and any portability or credit-for-prior-cover document. These establish when coverage actually began and whether it has been continuous - the facts that decide waiting periods and the moratorium protection.",
      documents: [
        "First policy schedule",
        "All renewal certificates",
        "Premium payment receipts",
        "Portability / prior-cover credit letter (if any)",
      ],
    });
  }

  if (disclosureGround) {
    steps.push({
      title: "Get your own copy of the proposal form and medical records",
      description:
        "Request the proposal form the insurer holds (you are entitled to see what was recorded) and collect the medical records that existed around the inception date. Compare them before responding; never fill gaps from memory.",
      documents: ["Proposal form copy", "Pre-policy medical records", "Diagnostic reports"],
    });
  } else {
    steps.push({
      title: "Collect the hospitalisation evidence",
      description:
        "Assemble the discharge summary, diagnostic reports, prescriptions and bills, plus the claim submission acknowledgement. These prove what was treated and claimed.",
      documents: [
        "Hospital discharge summary",
        "Diagnostic reports and prescriptions",
        "Bills and claim submission acknowledgement",
      ],
    });
  }

  steps.push({
    title: "Send a written grievance to the insurer's Grievance Redressal Officer",
    description:
      "Use the ready-to-send message below. Send it to the insurer's grievance officer (the contact is printed on your policy schedule and the insurer's website) and ask for a written reply with reasons and documents. Keep the acknowledgement and any reference number.",
    documents: ["Rejection letter", "Policy schedule", "Evidence listed above"],
  });

  steps.push({
    title: "If the insurer does not resolve it, escalate on IRDAI's Bima Bharosa portal",
    description:
      "Register the grievance on IRDAI's Bima Bharosa portal with your insurer, policy and claim details, attaching the same documents and quoting the insurer's grievance reference number. The portal tracks the complaint and forwards it to the insurer.",
    link: { label: "Open Bima Bharosa", url: BIMA_BHAROSA_URL },
  });

  steps.push({
    title: "Use the Insurance Ombudsman route if it remains unresolved",
    description:
      "The Ombudsman route is available after you first complained to the insurer in writing and it rejected your complaint, replied unsatisfactorily, or did not reply within one month. File within one year of the insurer's rejection or reply, for amounts within the Ombudsman award limits. Read the council's procedure page and Rule 14 of the Insurance Ombudsman Rules, 2017 to confirm your eligibility and the current limits before filing.",
    link: { label: "Ombudsman procedure", url: OMBUDSMAN_PROCEDURE_URL },
    documents: ["Insurer grievance reply", "Rejection letter", "All correspondence"],
  });

  if (verdict === "INSUFFICIENT_INFORMATION") {
    steps.push({
      title: "Pause escalations until the missing records are in hand",
      description:
        "The assessment is preliminary because key facts are missing. Collect the records listed above first; conclusions and the tone of your appeal should follow the records, not the other way round.",
      documents: missingInformation.slice(0, 4),
    });
  }

  return steps;
}

export function buildChecklist(details: ClaimDetails, verdict: VerdictCategory): ChecklistItem[] {
  const reason = (details.rejectionReason ?? "").toLowerCase();
  const items: ChecklistItem[] = [
    { id: "rejection-letter", label: "Insurer's rejection letter", why: "The document you are responding to." },
    { id: "policy-schedule", label: "Current policy schedule with UIN", why: "Identifies the exact wording version the insurer must apply." },
    { id: "claim-docs", label: "Claim submission documents and acknowledgement", why: "Shows what was submitted and when." },
    { id: "discharge-summary", label: "Hospital discharge summary", why: "Records diagnosis, treatment and admission dates." },
    { id: "diagnostic-reports", label: "Diagnostic reports and prescriptions", why: "Evidence for the treated condition and its timeline." },
    { id: "policy-wording", label: "Complete policy wording PDF", why: "Needed to verify the clause the insurer cites." },
    { id: "renewal-records", label: "First policy schedule and all renewal certificates", why: "Establish inception date and continuous coverage." },
  ];
  if (/non-?disclosure|misrepresentation|proposal form/.test(reason)) {
    items.push({
      id: "proposal-form",
      label: "Copy of the proposal form submitted at inception",
      why: "Shows exactly what was declared and what was not.",
    });
    items.push({
      id: "pre-policy-records",
      label: "Medical records predating the first policy",
      why: "Relevant to the disclosure dispute and its timeline.",
    });
  }
  if (details.waitingPeriodMonths) {
    items.push({
      id: "portability-records",
      label: "Prior-policy / portability / waiting-period credit records",
      why: "Prior continuous cover can reduce waiting periods still to run.",
    });
  }
  if (verdict === "POTENTIALLY_UNFAIR" || verdict === "QUESTIONABLE") {
    items.push({
      id: "correspondence",
      label: "All written correspondence with the insurer",
      why: "Needed if the dispute is escalated to Bima Bharosa or the Ombudsman.",
    });
  }
  return items;
}

function customerName(details: ClaimDetails): string {
  return details.customerName?.split(/\s+/).slice(0, 2).join(" ") ?? "the policyholder";
}

function referenceLine(details: ClaimDetails): string {
  const parts = [`Claim Number: ${details.claimNumber ?? "[please insert]"}`];
  if (details.policyNumber) parts.push(`Policy Number: ${details.policyNumber}`);
  return parts.join(" | ");
}

export function buildGrievanceEmail(
  details: ClaimDetails,
  verdict: VerdictCategory,
  regulatoryNotes: string[]
): { subject: string; body: string } {
  const name = customerName(details);
  const insurerShort = details.insurerName?.split(" Limited")[0] ?? "the insurance company";
  const appealTone = verdict === "POTENTIALLY_UNFAIR" || verdict === "QUESTIONABLE";
  const subject = appealTone
    ? `Request for review of rejected health insurance claim ${details.claimNumber ?? "[claim number]"}`
    : `Request for detailed information regarding rejected claim ${details.claimNumber ?? "[claim number]"}`;

  const lines: string[] = [];
  lines.push(`To the Grievance Redressal Officer, ${insurerShort}.`);
  lines.push("");
  lines.push(`Subject: ${subject}`);
  lines.push("");
  lines.push(`Dear Sir/Madam,`);
  lines.push("");
  lines.push(`I am ${name}${details.policyNumber ? `, covered under policy ${details.policyNumber}` : ", a policyholder of your health insurance plan"}. This email concerns my health insurance claim rejected by your letter dated ${details.rejectionDate ?? "[date of the rejection letter]"}. ${referenceLine(details)}.`);
  lines.push("");
  lines.push(
    `My understanding is that the claim was rejected on the following stated ground: "${details.rejectionReason ?? "[state the rejection reason as given in the letter]"}". ${
      details.hospitalisationFrom
        ? `The hospitalisation was from ${details.hospitalisationFrom}${details.hospitalisationTo ? ` to ${details.hospitalisationTo}` : ""}${
            details.diagnosis ? `, for ${details.diagnosis}` : ""
          }${details.treatment ? ` (${details.treatment})` : ""}${details.claimedAmount ? `, and the amount claimed was ${details.claimedAmount}` : ""}.`
        : "The relevant hospitalisation details are set out in the claim file referenced above."
    }`
  );
  lines.push("");
  lines.push("I do not accept the decision as adequately explained at this stage, and I request the following in writing:");
  lines.push("1. The exact clause number and full text of the policy wording applied, with the policy wording version/UIN;");
  lines.push("2. The calculation of any waiting period relied on, including the inception date and dates used;");
  lines.push("3. Copies of the proposal form and any medical-panel opinion relied on; and");
  lines.push("4. A reasoned, written reconsideration of the claim.");
  lines.push("");
  if (regulatoryNotes.length) {
    for (const note of regulatoryNotes) {
      lines.push(note);
      lines.push("");
    }
  }
  lines.push("I am attaching, or will provide on request, the following supporting documents:");
  const attachments = [
    "the rejection letter",
    details.policyNumber ? "the policy schedule" : "the policy schedule for the relevant year",
    details.hospitalisationFrom ? "the hospital discharge summary" : "the hospital discharge summary",
    "the claim submission acknowledgement",
    details.policyInceptionDate ? "renewal records evidencing continuous coverage" : "the original policy schedule and renewal certificates",
  ];
  attachments.forEach((a, i) => lines.push(`${i + 1}. ${a};`));
  lines.push("");
  lines.push(
    appealTone
      ? "I request that the claim be re-examined on the above basis, and that any continued refusal be supported by the specific clause wording and calculations in writing. I would appreciate a response within the timeframe applicable under IRDAI grievance-redressal norms."
      : "This email is a request for information and a reasoned explanation at this stage. Once I receive the clause wording and calculations, I will respond further."
  );
  lines.push("");
  lines.push("Kindly acknowledge this email and provide a reference number for this grievance.");
  lines.push("");
  lines.push("Yours faithfully,");
  lines.push(`${details.customerName ?? name}`);
  lines.push("[Registered mobile number] | [Registered email address]");

  return { subject, body: lines.join("\n") };
}

export function regulatoryNotesForEmail(details: ClaimDetails, verdict: VerdictCategory): string[] {
  const notes: string[] = [];
  const reason = (details.rejectionReason ?? "").toLowerCase();
  if (/non-?disclosure|misrepresentation|proposal form/.test(reason) && details.policyInceptionDate && details.hospitalisationFrom) {
    notes.push(
      `I note that my policy commenced on ${details.policyInceptionDate} and has been renewed continuously since then, and the hospitalisation occurred on ${details.hospitalisationFrom}. I request that you confirm in writing how the applicable policy contestability provisions apply to a policy with this duration of continuous coverage, with specific reference to the moratorium protection under IRDAI's Master Circular on Health Insurance Business (ref IRDAI/HLT/CIR/PRO/84/5/2024 dated 29 May 2024) and any exceptions you rely on.`
    );
  }
  if (details.waitingPeriodMonths && !details.policyInceptionDate) {
    notes.push(
      "The rejection letter applies a waiting-period ground but refers only to the current policy period. Please confirm the inception date of the first policy, the waiting periods already credited (including any portability or prior-cover credit), and the exact waiting-period clause applied."
    );
  }
  if (verdict === "LIKELY_JUSTIFIED") {
    notes.push(
      "While I accept that a waiting period may apply, I request the clause text and the calculation so that I can verify the position independently."
    );
  }
  return notes;
}

export function buildReportText(result: AnalysisResult): string {
  const lines: string[] = [];
  lines.push("CLAIMSAATHI - HEALTH INSURANCE CLAIM REJECTION ANALYSIS");
  lines.push("Understand your rejection. Know your rights. Take your next step.");
  lines.push("");
  lines.push(`Analysis date: ${result.analysisDate}`);
  lines.push(`Analysis mode: ${result.mode === "LIVE_AI" ? "Live AI analysis" : "Demonstration analysis"}`);
  lines.push(`Source: ${result.sourceLabel}`);
  lines.push(`Verdict: ${result.verdict}`);
  lines.push(`Confidence: ${result.confidence}`);
  lines.push("");
  lines.push("WHAT HAPPENED");
  lines.push(result.summary);
  lines.push("");
  lines.push("INSURER'S REASONING");
  lines.push(result.insurerReasoning);
  lines.push("");
  lines.push("ASSESSMENT");
  result.assessment.forEach((a) => lines.push(`- ${a}`));
  lines.push("");
  lines.push("CLAIM DETAILS EXTRACTED");
  Object.entries(result.details).forEach(([key, value]) => {
    const display = Array.isArray(value) ? value.join("; ") : typeof value === "number" ? String(value) : value;
    if (display !== undefined && display !== null) lines.push(`${key}: ${display}`);
  });
  lines.push("");
  lines.push("REGULATORY CHECKS");
  result.regulatoryFindings.forEach((f) => {
    lines.push(`- ${f.title}: ${f.applicable}. ${f.explanation}`);
    f.sources.forEach((s) => lines.push(`    Source: ${s.title} - ${s.url}`));
  });
  lines.push("");
  lines.push("WHAT SUPPORTS THE INSURER");
  result.supportsInsurer.forEach((x) => lines.push(`- ${x}`));
  lines.push("");
  lines.push("WHAT SUPPORTS YOU");
  result.supportsCustomer.forEach((x) => lines.push(`- ${x}`));
  lines.push("");
  lines.push("MISSING INFORMATION");
  result.missingInformation.forEach((x) => lines.push(`- ${x}`));
  lines.push("");
  lines.push("WHAT COULD CHANGE THE CONCLUSION");
  result.whatCouldChange.forEach((x) => lines.push(`- ${x}`));
  lines.push("");
  lines.push("POLICY SOURCES");
  result.policySources.forEach((s) => lines.push(`- ${s.title} (${s.status}) - ${s.url}`));
  lines.push("");
  lines.push("ACTION PLAN");
  result.actionPlan.forEach((s, i) => {
    lines.push(`${i + 1}. ${s.title}`);
    lines.push(`   ${s.description}`);
  });
  lines.push("");
  lines.push("EVIDENCE CHECKLIST");
  result.checklist.forEach((c) => lines.push(`[ ] ${c.label} - ${c.why}`));
  lines.push("");
  lines.push("READY-TO-SEND GRIEVANCE EMAIL");
  lines.push(`Subject: ${result.grievanceEmail.subject}`);
  lines.push("");
  lines.push(result.grievanceEmail.body);
  lines.push("");
  lines.push("DISCLAIMER");
  lines.push(
    "ClaimSaathi provides informational assistance only. It is not legal advice and not a guarantee of claim approval or rejection. Policy clauses, quotations and regulatory positions should be verified against official documents before you rely on them."
  );
  return lines.join("\n");
}
