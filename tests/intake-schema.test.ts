import { describe, expect, it } from 'vitest';
import {
  MAX_INTAKE_CHARS,
  intakeOutputSchema,
  intakeRequestSchema,
  leadSchema,
  workloadLineSchema,
} from '@/lib/schemas';

const goodLine = {
  label: 'Support bot',
  modelId: 'gpt-6.3-astra',
  requestsPerMonth: 40_000,
  avgInputTokens: 3000,
  avgOutputTokens: 300,
  task: 'chat',
  quality: 'good_enough',
  repeatedPrefixShare: 0.6,
  batchableShare: 0,
  inferredFields: ['avgInputTokens', 'avgOutputTokens'],
};

describe('LLM intake output validation', () => {
  it('accepts well-formed output and keeps which fields were inferred', () => {
    const r = intakeOutputSchema.safeParse({ lines: [goodLine] });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.lines[0]?.inferredFields).toEqual(['avgInputTokens', 'avgOutputTokens']);
  });

  it('turns an unrecognised model name into null instead of failing the whole intake', () => {
    const r = intakeOutputSchema.safeParse({ lines: [{ ...goodLine, modelId: 'gpt-4' }] });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.lines[0]?.modelId).toBeNull();
  });

  it('rejects invented task types, out-of-range shares and negative volumes', () => {
    expect(intakeOutputSchema.safeParse({ lines: [{ ...goodLine, task: 'poetry' }] }).success).toBe(false);
    expect(intakeOutputSchema.safeParse({ lines: [{ ...goodLine, batchableShare: 1.5 }] }).success).toBe(false);
    expect(intakeOutputSchema.safeParse({ lines: [{ ...goodLine, repeatedPrefixShare: -0.1 }] }).success).toBe(false);
    expect(intakeOutputSchema.safeParse({ lines: [{ ...goodLine, requestsPerMonth: -5 }] }).success).toBe(false);
  });

  it('rejects empty output, missing fields and more than 10 lines', () => {
    expect(intakeOutputSchema.safeParse({ lines: [] }).success).toBe(false);
    expect(intakeOutputSchema.safeParse({ lines: Array(11).fill(goodLine) }).success).toBe(false);
    const missingTask = Object.fromEntries(Object.entries(goodLine).filter(([k]) => k !== 'task'));
    expect(intakeOutputSchema.safeParse({ lines: [missingTask] }).success).toBe(false);
    expect(intakeOutputSchema.safeParse('not json at all').success).toBe(false);
  });

  it('enforces the input length cap before any LLM call', () => {
    expect(intakeRequestSchema.safeParse({ text: 'a'.repeat(MAX_INTAKE_CHARS) }).success).toBe(true);
    expect(intakeRequestSchema.safeParse({ text: 'a'.repeat(MAX_INTAKE_CHARS + 1) }).success).toBe(false);
    expect(intakeRequestSchema.safeParse({ text: 'too short' }).success).toBe(false);
  });

  it('rejects a reviewed workload line with an unknown model or an unknown source key', () => {
    const base = {
      id: 'l1', label: 'x', modelId: 'claude-opus-5-5', requestsPerMonth: 1, avgInputTokens: 1,
      avgOutputTokens: 0, task: 'chat', quality: 'good_enough', repeatedPrefixShare: 0, batchableShare: 0, sources: {},
    };
    expect(workloadLineSchema.safeParse(base).success).toBe(true);
    expect(workloadLineSchema.safeParse({ ...base, modelId: 'gpt-4' }).success).toBe(false);
    expect(workloadLineSchema.safeParse({ ...base, sources: { bogus: 'user' } }).success).toBe(false);
  });

  it('normalises lead emails and rejects bots that fill the honeypot', () => {
    const ok = leadSchema.parse({ email: '  Jane@Example.COM ', reportId: 'abcdefgh' });
    expect(ok.email).toBe('jane@example.com');
    expect(leadSchema.safeParse({ email: 'a@b.com', reportId: 'abcdefgh', website: 'spam.example' }).success).toBe(false);
    expect(leadSchema.safeParse({ email: 'not-an-email', reportId: 'abcdefgh' }).success).toBe(false);
  });
});
