/** Provider-neutral shape of one LLM answer. Each provider module converts its raw response into this. */
export interface LlmResponse {
  content: Array<{ type: string; name?: string; input?: unknown; text?: string }>;
  usage?: { input_tokens: number; output_tokens: number };
  stop_reason?: string;
}
