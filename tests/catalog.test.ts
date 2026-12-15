import { describe, expect, it } from "vitest";
import { MODELS } from "@/data/models";
import { TIERS_BY_MODEL } from "@/data/tiers";
import { MODEL_IDS, PROVIDERS } from "@/types/models";
import { TASK_TYPES } from "@/types/workload";

describe("model catalog", () => {
  it("has exactly one spec per MODEL_ID", () => {
    expect(MODELS.map((m) => m.id).sort()).toEqual([...MODEL_IDS].sort());
  });

  it("covers all six providers", () => {
    expect(new Set(MODELS.map((m) => m.provider))).toEqual(new Set(PROVIDERS));
  });

  it("has a tier for every model and task type", () => {
    for (const id of MODEL_IDS) {
      for (const task of TASK_TYPES)
        expect(TIERS_BY_MODEL[id][task]).toBeDefined();
    }
  });

  it("has positive prices and traceable provenance", () => {
    for (const m of MODELS) {
      expect(m.inputPer1M).toBeGreaterThan(0);
      expect(m.outputPer1M).toBeGreaterThan(0);
      expect(m.sourceUrl).toMatch(/^https:\/\//);
      expect(m.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("never claims cache support without a read price, or batch support without a discount", () => {
    for (const m of MODELS) {
      if (m.cache.supported) expect(m.cache.readPer1M).not.toBeNull();
      if (m.batch.supported) expect(m.batch.discount).toBeGreaterThan(0);
    }
  });
});
