/**
 * Synthetic practice cases. These are fictional demonstration letters written for this
 * project; they are seeded on purpose so reviewers can exercise the whole workflow
 * without uploading a real document. No real customer data is used anywhere.
 */

export interface SampleCase {
  id: string;
  title: string;
  insurer: string;
  plan: string;
  headline: string;
  letter: string;
}

export const SAMPLE_CASES: SampleCase[] = [
  {
    id: "hdfc-optima-secure-moratorium",
    title: "Non-disclosure after 5 years of continuous cover",
    insurer: "HDFC ERGO General Insurance Company Limited",
    plan: "Optima Secure",
    headline: "Heart-attack claim rejected citing a condition not disclosed in 2021.",
    letter: `HDFC ERGO GENERAL INSURANCE COMPANY LIMITED
Registered Office: 6th Floor, Leela Business Park, Andheri-Kurla Road, Andheri (East), Mumbai 400 059

CLAIM REJECTION COMMUNICATION

Date of letter: 21 November 2026
Insurer: HDFC ERGO General Insurance Company Limited
Customer Name: Rakesh Verma
Policy Number: HDF-ERG-OPT-2021-884310
Plan: Optima Secure (Health Insurance Policy)
Claim Number: CLM-HDF-2026-554871
Sum Insured: Rs. 10,00,000 (unchanged since first policy; no enhancement taken)
First policy start date: 18 August 2021
Policy renewed continuously every year without a break; the current renewal is effective from 18 August 2026.
No previous health insurance policy before 18 August 2021.

Hospitalisation: admitted on 5 November 2026 and discharged on 9 November 2026.
Diagnosis: acute myocardial infarction (heart attack).
Treatment: angioplasty with stent placement.
Amount claimed: Rs. 3,42,000.

Reason for rejection: The claim is declined on grounds of non-disclosure of a pre-existing medical condition in the proposal form. Our medical panel notes that the customer has been on medication for high blood pressure (hypertension) since 2018, which was not declared in the proposal form signed on 18 August 2021. The policy contract is therefore void ab initio for the relevant insured person under the disclosure provisions of the policy wording, and the claim is not payable.

The customer may approach the grievance redressal officer of the company in case of any dissatisfaction with this decision.`,
  },
  {
    id: "care-supreme-ped-waiting",
    title: "Waiting period invoked on a renewal-year claim",
    insurer: "Care Health Insurance Company Limited",
    plan: "Care Supreme",
    headline: "Diabetic-foot surgery claim rejected citing a 36-month waiting period.",
    letter: `CARE HEALTH INSURANCE COMPANY LIMITED
Corporate Office: 5th Floor, Vatika Towers, Golf Course Road, Sector 43, Gurugram, Haryana

CLAIM DENIAL LETTER

Date of letter: 6 November 2026
Insurer: Care Health Insurance Company Limited
Customer Name: Sunita Nair
Policy Number: CARE-SUP-2026-771204
Plan: Care Supreme
Claim Number: CLM-CARE-2026-331902
Sum Insured: Rs. 7,00,000
Policy type: Renewal
Current policy period: 10 February 2026 to 9 February 2027.
Diabetes was declared in the proposal form and is recorded as a declared pre-existing condition since 2019.

Hospitalisation: admitted on 19 October 2026 and discharged on 24 October 2026.
Diagnosis: diabetic foot infection (complication of declared diabetes).
Treatment: surgical debridement and wound management.
Amount claimed: Rs. 1,86,500.

Reason for rejection: The claimed hospitalisation arises directly from a pre-existing disease and its complications. The Care Supreme policy wording applies a waiting period of 36 months for pre-existing diseases and their direct complications. As per the policy terms applicable to the current policy period, the waiting period for complications of declared pre-existing conditions has not been completed, and the claim is therefore not payable.

For any queries regarding this decision, the customer may write to the grievance redressal officer of the company.`,
  },
  {
    id: "niva-reassure-specified-disease",
    title: "24-month specified-disease waiting period",
    insurer: "Niva Bupa Health Insurance Company Limited",
    plan: "ReAssure 2.0",
    headline: "Hernia repair claim rejected under a listed-condition waiting period.",
    letter: `NIVA BUPA HEALTH INSURANCE COMPANY LIMITED
Registered Office: 2nd Floor, Tower A, Unitech Business Park, Sector 41, Gurugram, Haryana

CLAIM REPUDIATION LETTER

Date of letter: 2 October 2026
Insurer: Niva Bupa Health Insurance Company Limited
Customer Name: Arjun Mehta
Policy Number: NB-RE-2025-226410
Plan: ReAssure 2.0
Claim Number: CLM-NB-2026-118844
Sum Insured: Rs. 5,00,000
First policy inception date: 6 May 2025.
Renewal effective from 6 May 2026 (second policy year).
No health insurance policy was held before 6 May 2025.

Hospitalisation: admitted on 14 September 2026 and discharged on 15 September 2026.
Diagnosis: inguinal hernia; the condition was first diagnosed in August 2026.
Treatment: planned laparoscopic inguinal hernia repair.
Amount claimed: Rs. 94,000.

Reason for rejection: The policy wording for ReAssure 2.0 lists specified diseases and treatments, including hernia, for which a waiting period of 24 months applies from the date of inception of the first policy. The hospitalisation occurred before 24 months from 6 May 2025, so the claim for the listed treatment is not payable under the applicable waiting-period clause.

The customer may contact the grievance redressal officer of the company for any clarification regarding this repudiation.`,
  },
];

export function getSampleCase(id: string): SampleCase | undefined {
  return SAMPLE_CASES.find((c) => c.id === id);
}
