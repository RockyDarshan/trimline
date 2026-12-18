// Diagnostic: how fast does Gemini answer from THIS machine, and which request settings are slow?
// Run:  node --env-file=.env.local scripts/probe-gemini.mjs
// Prints status, seconds and token usage per request. Never prints the API key.
const key = process.env.GEMINI_API_KEY;
const base = process.env.GEMINI_BASE ?? 'https://generativelanguage.googleapis.com';
const model = process.env.GEMINI_MODEL ?? 'gemini-4-hydrogen';
if (!key) {
  console.error('GEMINI_API_KEY is missing. Run with --env-file=.env.local from the project root.');
  process.exit(1);
}

const plain = { contents: [{ role: 'user', parts: [{ text: 'Say hi in five words.' }] }] };

const forced = (generationConfig) => ({
  contents: [{ role: 'user', parts: [{ text: 'We run a support bot, 40k chats a month on Claude Sonnet 5.5.' }] }],
  tools: [{
    functionDeclarations: [{
      name: 'submit_workload',
      description: 'Submit the extracted workload.',
      parameters: {
        type: 'object',
        properties: { label: { type: 'string' }, requestsPerMonth: { type: 'integer' } },
        required: ['label', 'requestsPerMonth'],
      },
    }],
  }],
  toolConfig: { functionCallingConfig: { mode: 'ANY', allowedFunctionNames: ['submit_workload'] } },
  generationConfig,
});

async function probe(name, body, timeoutMs = 60_000) {
  const started = Date.now();
  const secs = () => ((Date.now() - started) / 1000).toFixed(1);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${base}/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = undefined; }
    console.log(`${name}: HTTP ${res.status} in ${secs()}s`);
    if (!res.ok) {
      console.log('   error:', String(json?.error?.message ?? text).slice(0, 300));
      return;
    }
    const candidate = json?.candidates?.[0];
    const parts = candidate?.content?.parts ?? [];
    const kinds = parts.map((p) => (p.functionCall ? 'functionCall' : p.thought ? 'thought' : p.text !== undefined ? 'text' : 'other'));
    console.log('   finishReason:', candidate?.finishReason, '| parts:', kinds.join(', ') || 'none');
    console.log('   usage:', JSON.stringify(json?.usageMetadata));
  } catch (err) {
    const cause = err?.cause;
    const code = cause?.code ?? cause?.errors?.[0]?.code ?? cause?.message ?? err?.message;
    const why = err?.name === 'AbortError' ? `no answer after ${timeoutMs / 1000}s` : code;
    console.log(`${name}: FAILED after ${secs()}s - ${why}`);
  } finally {
    clearTimeout(timer);
  }
}

console.log(`Model: ${model}  (each request waits up to 60s)\n`);
await probe('1 plain text            ', plain);
await probe('2 forced call, default  ', forced({ maxOutputTokens: 1200 }));
await probe('3 forced, thinkingBudget 0', forced({ maxOutputTokens: 1200, thinkingConfig: { thinkingBudget: 0 } }));
await probe('4 forced, thinkingLevel low', forced({ maxOutputTokens: 1200, thinkingConfig: { thinkingLevel: 'low' } }));
console.log('\nDone. Send me this output (it contains no secrets).');
