"use client";

import { useRef, useState } from "react";
import { FileText, UploadCloud } from "lucide-react";
import { extractTextFromFile, DocumentParseError, MAX_FILE_BYTES } from "@/lib/documentParser";

export default function LetterUploader({
  onTextExtracted,
  busy,
}: {
  onTextExtracted: (text: string, label: string) => void;
  busy: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setExtracting(true);
    try {
      const text = await extractTextFromFile(file);
      setFileName(file.name);
      onTextExtracted(text, `Uploaded file: ${file.name}`);
    } catch (err) {
      setError(err instanceof DocumentParseError ? err.message : "The file could not be read. Please try another file or paste the text.");
    } finally {
      setExtracting(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <div
        className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-brand-300 bg-brand-50/50 px-4 py-8 text-center"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleFile(e.dataTransfer.files?.[0]);
        }}
      >
        <UploadCloud className="h-6 w-6 text-brand-700" aria-hidden />
        <div>
          <p className="text-sm font-medium text-brand-900">Upload the rejection letter</p>
          <p className="mt-1 text-xs text-slate-600">
            PDF or TXT, up to {Math.round(MAX_FILE_BYTES / (1024 * 1024))} MB. The file is read in your browser;
            only the extracted text is analysed.
          </p>
        </div>
        <button
          type="button"
          disabled={busy || extracting}
          onClick={() => inputRef.current?.click()}
          className="rounded-lg border border-brand-300 bg-white px-4 py-2 text-sm font-medium text-brand-800 hover:bg-brand-50 disabled:opacity-60"
        >
          {extracting ? "Reading file…" : "Choose file"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.txt,application/pdf,text/plain"
          className="hidden"
          onChange={(e) => void handleFile(e.target.files?.[0] ?? undefined)}
        />
        {fileName ? (
          <p className="flex items-center gap-1 text-xs text-teal-700">
            <FileText className="h-3.5 w-3.5" aria-hidden />
            Extracted text from {fileName} into the box below — review it before analysing.
          </p>
        ) : null}
      </div>
      {error ? (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
