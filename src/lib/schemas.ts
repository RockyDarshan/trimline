import { z } from 'zod';
import { MODEL_IDS } from '@/types/models';
import { QUALITY_REQS, TASK_TYPES, TRACKED_FIELDS, type WorkloadLine } from '@/types/workload';

export const MAX_INTAKE_CHARS = 1000;
export const MAX_LINES = 10;

const share = z.number().min(0).max(1);
const sourceEnum = z.enum(['user', 'inferred']);

export const sourcesSchema = z
  .object({
    modelId: sourceEnum.optional(),
    requestsPerMonth: sourceEnum.optional(),
    avgInputTokens: sourceEnum.optional(),
    avgOutputTokens: sourceEnum.optional(),
    task: sourceEnum.optional(),
    quality: sourceEnum.optional(),
    repeatedPrefixShare: sourceEnum.optional(),
    batchableShare: sourceEnum.optional(),
  })
  .strict();

// --- Workload (manual form and post-review intake) ---
export const workloadLineSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().trim().min(1).max(80),
  modelId: z.enum(MODEL_IDS),
  requestsPerMonth: z.number().int().min(0).max(10_000_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(0).max(500_000),
  task: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQS),
  repeatedPrefixShare: share,
  batchableShare: share,
  retryRate: z.number().min(0).max(5).optional(),
  historyTokens: z.number().int().min(0).max(2_000_000).optional(),
  sources: sourcesSchema,
}) satisfies z.ZodType<WorkloadLine>;

export const workloadSchema = z.object({
  lines: z.array(workloadLineSchema).min(1).max(MAX_LINES),
});

// --- Intake (the only LLM boundary) ---
export const intakeRequestSchema = z.object({
  text: z.string().trim().min(10).max(MAX_INTAKE_CHARS),
});

export const intakeLineSchema = z.object({
  label: z.string().trim().min(1).max(80),
  // An unrecognised model string becomes null instead of failing the whole parse;
  // the review screen then forces the user to pick one.
  modelId: z.enum(MODEL_IDS).nullable().catch(null),
  requestsPerMonth: z.number().int().min(0).max(10_000_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(0).max(500_000),
  task: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQS),
  repeatedPrefixShare: share,
  batchableShare: share,
  inferredFields: z.array(z.enum(TRACKED_FIELDS)).max(TRACKED_FIELDS.length),
});

export const intakeOutputSchema = z.object({
  lines: z.array(intakeLineSchema).min(1).max(MAX_LINES),
});
export type IntakeOutput = z.infer<typeof intakeOutputSchema>;

// --- Lead capture ---
export const SPEND_BANDS = ['under_1k', '1k_5k', '5k_20k', '20k_100k', 'over_100k'] as const;
export const LEAD_INTENTS = ['save_report', 'price_alert'] as const;

export const leadSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  company: z.string().trim().max(100).optional(),
  role: z.string().trim().max(100).optional(),
  spendBand: z.enum(SPEND_BANDS).optional(),
  reportId: z.string().regex(/^[A-Za-z0-9_-]{8,40}$/),
  intent: z.enum(LEAD_INTENTS).default('save_report'),
  wantsCall: z.boolean().default(false),
  // Honeypot: real users never see or fill this. Any value means a bot.
  website: z.string().max(0).optional(),
});
export type LeadInput = z.infer<typeof leadSchema>;
