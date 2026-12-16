import type { Tier } from '@/types/models';
import type { QualityReq } from '@/types/workload';
import type { LeverName } from '@/types/report';

/**
 * Levers run in this order. Each lever prices against the output of the previous one,
 * so savings sum exactly to baseline - final and nothing is counted twice.
 * Why this order:
 *  1. downgrade  - decides WHICH model(s); every later lever prices that choice, never the discarded model.
 *  2. routing    - splits traffic between the downgrade target and a cheaper "easy" model.
 *  3. caching    - reprices input per model, so it must come after model choice.
 *  4. batch      - discounts the already-cached cost on the batchable share.
 *  5. committed  - Meterline's flat discount on whatever is left.
 */
export const LEVER_ORDER: readonly LeverName[] = ['downgrade', 'routing', 'caching', 'batch', 'committed'];

/** Minimum tier a model must hold for the task to satisfy the user's requirement. */
export const REQUIRED_TIER: Record<QualityReq, Tier> = {
  must_stay_frontier: 'frontier',
  good_enough: 'strong',
  cheapest_that_works: 'efficient',
};

/**
 * Share of requests routed to an "easy" model: the cheapest model one tier BELOW the requirement.
 * The easy model is never below 'efficient': 'basic' means no published benchmark score, and
 * Trimline does not route traffic to a model it cannot cite.
 * must_stay_frontier = 0: such requests cannot go to a sub-frontier model, and if a cheaper
 * frontier-tier model exists, lever 1 already chose it, so there is nothing left to route.
 * 70% / 50% are ASSUMPTIONS (typical support/classification traffic is mostly easy); to be
 * challenged in customer conversations.
 */
export const ROUTING_EASY_SHARE: Record<QualityReq, number> = {
  must_stay_frontier: 0,
  good_enough: 0.7,
  cheapest_that_works: 0.5,
};

/** Of the repeated-prefix tokens, this share is read from cache; the rest are (re)written. */
export const CACHE_HIT_RATE = 0.9;
/** Providers need a minimum cacheable prefix (commonly ~1,024 tokens). Below this, no caching savings. */
export const CACHE_MIN_PREFIX_TOKENS = 1024;

/** Meterline committed capacity: flat discount on list price. Stated assumption from the brief. */
export const COMMITTED_DISCOUNT = 0.2;

/** UI thresholds, in USD/month of savings EXCLUDING the committed lever (otherwise nobody is ever "efficient"). */
export const SAVINGS_HIGH_MONTHLY = 1000;
export const SAVINGS_LOW_MONTHLY = 50;
/** Below this fraction of current spend the setup is called already efficient. */
export const ALREADY_EFFICIENT_PCT = 0.05;
