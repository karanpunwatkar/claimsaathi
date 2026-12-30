/**
 * QA-only script: replicates the browser upload path headlessly.
 * 1. Extracts text from qa/sample-letter.pdf using the same pdfjs-dist build the app ships.
 * 2. Reads qa/sample-letter.txt as plain text (same code path as TXT uploads).
 * 3. POSTs both payloads to /api/analyze exactly as the workspace does.
 * 4. Asserts both analyses agree on verdict and key extracted details.
 */
import fs from "node:fs";

const API = "http://localhost:3000/api/analyze";

const pdfUrl = new URL("./sample-letter.pdf", import.meta.url);
const txtUrl = new URL("./sample-letter.txt", import.meta.url);

const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
const data = new Uint8Array(fs.readFileSync(pdfUrl));
const doc = await pdfjs.getDocument({
  data,
  isEvalSupported: false,
  standardFontDataUrl: new URL("../node_modules/pdfjs-dist/standard_fonts/", import.meta.url).pathname,
}).promise;
const page = await doc.getPage(1);
const content = await page.getTextContent();

// Mirrors src/lib/documentParser.ts pdfItemsToText().
let pdfText = "";
for (const item of content.items) {
  pdfText += typeof item.str === "string" ? item.str : "";
  pdfText += item.hasEOL ? "\n" : " ";
}
pdfText = pdfText
  .replace(/ {2,}/g, " ")
  .replace(/ ?\n ?/g, "\n")
  .replace(/\n{2,}/g, "\n")
  .trim();
const txtText = fs.readFileSync(txtUrl, "utf8");

async function analyze(text, sourceLabel) {
  const response = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, sourceLabel }),
  });
  if (!response.ok) throw new Error(`analyze failed: HTTP ${response.status}`);
  return (await response.json()).result;
}

const fromPdf = await analyze(pdfText, "Uploaded file: sample-letter.pdf");
const fromTxt = await analyze(txtText, "Uploaded file: sample-letter.txt");

const pick = (r) => ({
  verdict: r.verdict,
  claim: r.details.claimNumber,
  insurer: r.details.insurerName,
  plan: r.details.planName,
  period: r.details.policyPeriodFrom,
  hosp: r.details.hospitalisationFrom,
  waiting: r.details.waitingPeriodMonths,
  missing: r.missingInformation.length,
});
const a = pick(fromPdf);
const b = pick(fromTxt);
console.log("PDF-extracted text chars:", pdfText.length);
console.log("pdf analysis:", JSON.stringify(a));
console.log("txt analysis:", JSON.stringify(b));
const same = JSON.stringify(a) === JSON.stringify(b);
console.log(same ? "UPLOAD PARITY: PASS" : "UPLOAD PARITY: FAIL");
console.log("pdf verdict:", fromPdf.verdict, "| clauses fabricated:", fromPdf.policyExplanations.filter((e) => e.exactQuote || e.clauseNumber || e.page).length);
