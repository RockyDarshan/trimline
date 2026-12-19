import { MODELS } from '@/data/models';
import { QUALITY_LABELS, TASK_LABELS, TIER_LABELS } from '@/data/labels';
import { TIER_RANK } from '@/types/models';
import type { LeverStep, ModelOption } from '@/types/report';
import type { WorkloadLine } from '@/types/workload';
import { pct, pctSaved } from './format';
import { effectiveCost, getModel, listCost, meetsRequirement, tierOf } from './pricing';

/** Text built from templates only. No LLM writes any explanation. */

function tradeoff(line: WorkloadLine, id: ModelOption['modelId']): string {
  const m = getModel(id);
  const rankDiff = TIER_RANK[tierOf(id, line.task)] - TIER_RANK[tierOf(line.modelId, line.task)];
  const sentences: string[] = [];

  if (id === line.modelId) sentences.push('Your current model.');
  else if (rankDiff < 0) sentences.push(`Rated ${TIER_LABELS[tierOf(id, line.task)]} for ${TASK_LABELS[line.task]}, one step below your current model, but it still meets "${QUALITY_LABELS[line.quality]}".`);
  else if (rankDiff === 0) sentences.push('Same quality tier as your current model.');
  else sentences.push('A higher quality tier than your current model.');

  const limits: string[] = [];
  if (!m.cache.supported) limits.push('no prompt caching');
  if (!m.batch.supported) limits.push('no batch API');
  if (limits.length) sentences.push(`Limits: ${limits.join(', ')}.`);
  if (m.priceStatus === 'needs_recheck') sentences.push('Price is being re-verified.');
  return sentences.join(' ');
}

/** Up to three models that meet the requirement, cheapest first (after caching and batch). */
export function topOptions(line: WorkloadLine, count = 3): ModelOption[] {
  return MODELS.filter((m) => meetsRequirement(m.id, line.task, line.quality))
    .map((m) => ({ id: m.id, eff: effectiveCost(line, m.id), list: listCost(line, m.id) }))
    .sort((a, b) => a.eff - b.eff || a.list - b.list || a.id.localeCompare(b.id))
    .slice(0, count)
    .map((c) => ({
      modelId: c.id,
      tier: tierOf(c.id, line.task),
      monthlyCost: c.eff,
      tradeoff: tradeoff(line, c.id),
    }));
}

/** One sentence per line, assembled from which levers actually applied. */
export function buildReason(
  line: WorkloadLine,
  steps: LeverStep[],
  recommendedId: ModelOption['modelId'],
  routedId: ModelOption['modelId'] | null,
  routedShare: number,
): string {
  const applied = new Set(steps.filter((s) => s.applied && s.lever !== 'committed').map((s) => s.lever));
  const cur = getModel(line.modelId);
  const rec = getModel(recommendedId);
  const actions: string[] = [];

  if (applied.has('downgrade')) {
    const cheaperBy = 1 - listCost(line, recommendedId) / listCost(line, line.modelId);
    actions.push(`switch from ${cur.name} to ${rec.name} (${pctSaved(cheaperBy)} cheaper at list price)`);
  }
  if (applied.has('routing') && routedId) {
    actions.push(`route ${pct(routedShare)} of easy requests to ${getModel(routedId).name}`);
  }
  if (applied.has('caching')) actions.push('cache the repeated prefix');
  if (applied.has('batch')) actions.push('batch the traffic that can wait');

  if (actions.length === 0) {
    return `${cur.name} is already about as cheap as it gets for "${QUALITY_LABELS[line.quality]}" ${TASK_LABELS[line.task]}; the only saving left is Meterline's committed discount.`;
  }
  const [first = '', ...rest] = actions;
  let tail = '';
  if (rest.length === 1) tail = `, then ${rest[0]}`;
  else if (rest.length > 1) tail = `, then ${rest.slice(0, -1).join(', ')} and ${rest[rest.length - 1]}`;
  return `${first.charAt(0).toUpperCase()}${first.slice(1)}${tail}.`;
}
