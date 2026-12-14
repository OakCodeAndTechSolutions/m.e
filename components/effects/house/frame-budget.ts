export type FrameBudget = {
  elapsed: number;
  frames: number;
  slowWindows: number;
  consecutiveStalls: number;
  level: number;
  warmup: number;
};
export const MINIMUM_DPR = 0.5;
export const DPR_LEVELS = [1.5, 1.25, 1, 0.85, 0.7, MINIMUM_DPR] as const;
const LAST_NORMAL_LEVEL = DPR_LEVELS.length - 2;

export function createFrameBudget(initialDpr: number = DPR_LEVELS[0]): FrameBudget {
  const level = DPR_LEVELS.findIndex((dpr) => dpr <= initialDpr);
  return {
    elapsed: 0,
    frames: 0,
    slowWindows: 0,
    consecutiveStalls: 0,
    level: level < 0 ? DPR_LEVELS.length - 1 : level,
    warmup: 2,
  };
}

/** A single pause is harmless. Repeated stalls or missed frame budgets reduce resolution. */
export function sampleFrameBudget(sample: FrameBudget, delta: number): number | null {
  if (!Number.isFinite(delta) || delta <= 0 || delta > 0.65) {
    sample.elapsed = 0;
    sample.frames = 0;
    sample.slowWindows = 0;
    // The caller samples only visible, loaded frames. One gap can follow tab
    // suspension, but three in a row can also mean the GPU manages barely 1fps.
    sample.consecutiveStalls =
      Number.isFinite(delta) && delta > 0.65 ? sample.consecutiveStalls + 1 : 0;
    if (sample.consecutiveStalls < 3) return null;
    sample.consecutiveStalls = 0;
    if (sample.level === DPR_LEVELS.length - 1) return null;
    sample.level++;
    return DPR_LEVELS[sample.level]!;
  }
  sample.consecutiveStalls = 0;
  if (sample.warmup > 0) {
    sample.warmup -= delta;
    return null;
  }
  sample.elapsed += delta;
  sample.frames++;
  if (sample.elapsed < 1.5) return null;
  // Keep fine switchgear legible at 30fps. Reserve half resolution for
  // renderers still taking over 100ms per frame at the normal quality floor.
  const threshold = sample.level >= LAST_NORMAL_LEVEL ? 10 : 50;
  sample.slowWindows = sample.frames / sample.elapsed < threshold ? sample.slowWindows + 1 : 0;
  sample.elapsed = 0;
  sample.frames = 0;
  if (sample.slowWindows < 2 || sample.level === DPR_LEVELS.length - 1) return null;
  sample.slowWindows = 0;
  sample.level++;
  return DPR_LEVELS[sample.level]!;
}
