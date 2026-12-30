/**
 * QA-only script: generates a minimal single-page PDF whose text content mirrors a
 * rejection letter. Used to exercise the real pdf.js extraction path headlessly.
 */
import fs from "node:fs";

const LINES = [
  "Care Health Insurance Company Limited",
  "Date of letter: 6 November 2026",
  "Insurer: Care Health Insurance Company Limited",
  "Customer Name: Sunita Nair",
  "Policy Number: CARE-SUP-2026-771204",
  "Plan: Care Supreme",
  "Claim Number: CLM-CARE-2026-331902",
  "Sum Insured: Rs. 7,00,000",
  "Policy type: Renewal",
  "Current policy period: 10 February 2026 to 9 February 2027.",
  "Diabetes was declared in the proposal form since 2019.",
  "Hospitalisation: admitted on 19 October 2026 and discharged on 24 October 2026.",
  "Diagnosis: diabetic foot infection.",
  "Treatment: surgical debridement.",
  "Amount claimed: Rs. 1,86,500.",
  "Reason for rejection: A waiting period of 36 months applies to this claim.",
];

const esc = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

/** Splits long lines into short text-show runs, the way real PDF generators do. */
function lineChunks(line, max = 60) {
  const words = line.split(" ");
  const chunks = [];
  let current = "";
  for (const word of words) {
    if (current && (current + " " + word).length > max) {
      chunks.push(`${current} `);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

const textOps = ["BT", "/F1 11 Tf", "12 760 Td", "14 TL"]
  .concat(
    LINES.flatMap((line) =>
      lineChunks(line).flatMap((chunk) => [`(${esc(chunk)}) Tj`]).concat(["T*"])
    )
  )
  .concat(["ET"])
  .join("\n");

const objects = [
  "<< /Type /Catalog /Pages 2 0 R >>",
  "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
  "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
  `<< /Length ${textOps.length} >>\nstream\n${textOps}\nendstream`,
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
];

let pdf = "%PDF-1.4\n";
const offsets = [];
objects.forEach((body, index) => {
  offsets.push(pdf.length);
  pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
});
const xrefStart = pdf.length;
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
for (const offset of offsets) {
  pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
}
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

fs.writeFileSync(new URL("./sample-letter.pdf", import.meta.url), pdf, "latin1");
fs.writeFileSync(
  new URL("./sample-letter.txt", import.meta.url),
  LINES.join("\n") + "\n",
  "utf8"
);
console.log("wrote qa/sample-letter.pdf and qa/sample-letter.txt");
