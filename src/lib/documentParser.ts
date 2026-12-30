/**
 * Client-side document text extraction.
 *
 * Runs entirely in the browser: the uploaded file never leaves the user's device
 * until the extracted text is explicitly submitted for analysis. PDF parsing uses
 * pdf.js with a worker served from this app's own /public directory.
 */

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_EXTENSIONS = [".pdf", ".txt"];

export class DocumentParseError extends Error {}

function validateFile(file: File): void {
  const name = file.name.toLowerCase();
  const hasAcceptedExtension = ACCEPTED_EXTENSIONS.some((ext) => name.endsWith(ext));
  if (!hasAcceptedExtension) {
    throw new DocumentParseError(
      "Unsupported file type. Please upload a PDF or TXT file, or paste the letter text instead."
    );
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new DocumentParseError(
      `File is larger than ${Math.round(MAX_FILE_BYTES / (1024 * 1024))} MB. Please upload a smaller file or paste the text.`
    );
  }
  if (file.size === 0) {
    throw new DocumentParseError("The uploaded file appears to be empty.");
  }
}

/**
 * Rebuilds readable lines from pdf.js text items: word/item strings are joined with
 * spaces, and item-level end-of-line markers become real newlines. Line structure is
 * what the deterministic letter parser relies on, so this matters for PDF uploads.
 */
export function pdfItemsToText(
  items: { str?: string; hasEOL?: boolean }[]
): string {
  let out = "";
  for (const item of items) {
    out += typeof item.str === "string" ? item.str : "";
    out += item.hasEOL ? "\n" : " ";
  }
  return out
    .replace(/ {2,}/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

async function extractPdf(file: File): Promise<string> {
  try {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const data = new Uint8Array(await file.arrayBuffer());
    const doc = await pdfjs.getDocument({
      data,
      isEvalSupported: false,
      standardFontDataUrl: "/standard_fonts/",
    }).promise;
    const pages: string[] = [];
    for (let i = 1; i <= doc.numPages; i += 1) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const pageText = pdfItemsToText(
        content.items as { str?: string; hasEOL?: boolean }[]
      );
      if (pageText) {
        pages.push(`--- Page ${i} ---\n${pageText}`);
      }
    }
    const text = pages.join("\n\n");
    if (text.replace(/[^a-z]/gi, "").length < 40) {
      throw new DocumentParseError(
        "The PDF contains little or no selectable text. It may be a scanned image; please paste the letter text instead."
      );
    }
    return text;
  } catch (err) {
    if (err instanceof DocumentParseError) throw err;
    throw new DocumentParseError(
      "We could not read text from this PDF. Please try again, or paste the rejection letter text directly."
    );
  }
}

async function extractTxt(file: File): Promise<string> {
  const text = await file.text();
  if (!text.trim()) {
    throw new DocumentParseError("The text file appears to be empty.");
  }
  return text;
}

export async function extractTextFromFile(file: File): Promise<string> {
  validateFile(file);
  if (file.name.toLowerCase().endsWith(".pdf")) {
    return extractPdf(file);
  }
  return extractTxt(file);
}
