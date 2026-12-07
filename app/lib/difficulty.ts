import { Difficulty } from "./types";

/** Grace period before anything speeds up. */
const RAMP_START_MS = 8000;
/** How long it takes to reach the minimum reaction window. */
const RAMP_DURATION_MS = 150000;

const WINDOWS: Record<Difficulty, { start: number; min: number }> = {
  // hiirellä tähtääminen vie aikaa → ikkunat ~250 ms pidempiä kuin pelkillä näppäimillä
  chill: { start: 1800, min: 950 },
  normal: { start: 1450, min: 800 },
  insane: { start: 1150, min: 620 },
};

const MAX_FAKE: Record<Difficulty, number> = {
  chill: 0.12,
  normal: 0.25,
  insane: 0.4,
};

/** 0 → 1 over the run; eased so the early game stays readable. */
export function difficultyProgress(elapsedMs: number) {
  const t = Math.min(
    1,
    Math.max(0, (elapsedMs - RAMP_START_MS) / RAMP_DURATION_MS),
  );
  // ease-out: fast early growth, flattens near the top
  return 1 - (1 - t) * (1 - t);
}

/** Reaction window for a 0..1 difficulty progress. */
export function getReactionWindow(progress: number, diff: Difficulty) {
  const { start, min } = WINDOWS[diff];
  return start - (start - min) * progress;
}

/** Feints stay off at the very start, then ramp up to the difficulty's max. */
export function getFakeChance(progress: number, diff: Difficulty) {
  if (progress < 0.09) return 0;
  return MAX_FAKE[diff] * Math.min(1, (progress - 0.09) / 0.85);
}
