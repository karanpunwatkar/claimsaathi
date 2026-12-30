/**
 * Minimal server-side Gemini client.
 *
 * - Uses only server-side environment variables; the key never reaches the browser.
 * - Calls the Generative Language REST API directly so no extra SDK dependency is needed.
 * - Tries a list of model names so the integration keeps working across model renames.
 * - Enforces a JSON response and validates it loosely; the caller merges and sanitises.
 */

const DEFAULT_MODEL_CANDIDATES = [
  process.env.GEMINI_MODEL,
  "gemini-2.0-flash",
  "gemini-1.5-flash",
  "gemini-flash-latest",
].filter(Boolean) as string[];

export interface GeminiPart {
  text?: string;
}

export interface GeminiAnalysisResponse {
  details?: Record<string, unknown>;
  verdict?: string;
  confidence?: string;
  summary?: string;
  insurerReasoning?: string;
  assessment?: string[];
  supportsInsurer?: string[];
  supportsCustomer?: string[];
  missingInformation?: string[];
  whatCouldChange?: string[];
}

export class GeminiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiError";
  }
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 8);
}

export async function callGemini(prompt: string): Promise<GeminiAnalysisResponse> {
  const apiKey = process.env.GEMINI_API_KEY as string;
  const models = DEFAULT_MODEL_CANDIDATES;
  let lastError = "";

  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.2,
              response_mime_type: "application/json",
              maxOutputTokens: 4096,
            },
          }),
          signal: controller.signal,
        }
      );
      clearTimeout(timer);
      if (!response.ok) {
        lastError = `${model}: HTTP ${response.status}`;
        continue;
      }
      const payload = (await response.json()) as {
        candidates?: { content?: { parts?: GeminiPart[] } }[];
      };
      const text = payload.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
      if (!text) {
        lastError = `${model}: empty response`;
        continue;
      }
      return parseJsonLoose(text);
    } catch (err) {
      clearTimeout(timer);
      lastError = `${model}: ${(err as Error).message}`;
    }
  }
  throw new GeminiError(`Gemini request failed (${lastError})`);
}

function parseJsonLoose(text: string): GeminiAnalysisResponse {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : trimmed;
  try {
    return JSON.parse(candidate) as GeminiAnalysisResponse;
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1)) as GeminiAnalysisResponse;
      } catch {
        throw new GeminiError("Gemini returned malformed JSON");
      }
    }
    throw new GeminiError("Gemini returned malformed JSON");
  }
}
