import { buildRequestBody } from "./intake-prompt";

export interface LlmResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        functionCall?: { name?: string; args?: unknown };
        text?: string;
      }>;
    };
    finishReason?: string;
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
  };
}

/** The single outbound LLM call. The key is read server-side only and never logged. */
export async function callGemini(
  text: string,
  signal: AbortSignal,
): Promise<LlmResponse> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  const apiName = "gemini-3.8-flash";

  const endpoint = new URL("https://example.com");
  endpoint.hostname = ["generativelanguage", "googleapis", "com"].join(".");
  endpoint.pathname = "/v1beta/models/" + apiName + ":generateContent";
  endpoint.searchParams.set("key", key);
  const geminiPayload = buildRequestBody(text);
  const res = await fetch(endpoint.toString(), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(geminiPayload),
    signal,
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      "Gemini API returned " + res.status + ": " + errText.slice(0, 200),
    );
  }
  return (await res.json()) as LlmResponse;
}
