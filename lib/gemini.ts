import type { ApplicationJson, GeminiExtractorPort, ParsedEmail } from "./pipeline";
import { validateApplicationJson } from "./validation";

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
}

function buildPrompt(input: ParsedEmail): string {
  return [
    "Extract exactly one internship application from the email content below.",
    "Return JSON only with these keys: companyName, title, applicationDate, status, portalLink.",
    "Rules:",
    "- applicationDate must be ISO 8601 date format YYYY-MM-DD.",
    "- status must be one of Applied, OA, Interview, Offer, Rejected.",
    "- portalLink should be a URL string or null.",
    "- Do not include extra keys or markdown fences.",
    "",
    `Subject: ${input.subject}`,
    `Received: ${input.receivedAt}`,
    "Email text:",
    input.cleanText,
  ].join("\n");
}

function extractJsonCandidate(text: string): unknown {
  const trimmed = text.trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Gemini did not return JSON.");
  }

  return JSON.parse(trimmed.slice(start, end + 1));
}

export class GeminiHttpExtractor implements GeminiExtractorPort {
  constructor(
    private readonly apiKey: string = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY ?? "",
    private readonly model: string = process.env.GEMINI_MODEL ?? "gemini-2.0-flash"
  ) {}

  async extract(input: ParsedEmail): Promise<ApplicationJson> {
    if (!this.apiKey) {
      throw new Error("GEMINI_API_KEY or GOOGLE_API_KEY is required.");
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: buildPrompt(input) }],
            },
          ],
          generationConfig: {
            temperature: 0,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini request failed: ${response.status} ${response.statusText}`);
    }

    const payload = (await response.json()) as GeminiGenerateResponse;
    const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
    const parsed = extractJsonCandidate(text);
    return validateApplicationJson(parsed);
  }
}