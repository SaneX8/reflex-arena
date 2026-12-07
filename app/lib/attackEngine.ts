import { Attack, Difficulty, GearSet, Stance, Target } from "./types";
import {
  getReactionWindow,
  getFakeChance,
  difficultyProgress,
} from "./difficulty";

export const GEAR_FOR: Record<Stance, GearSet> = {
  arc: "staff",
  blade: "sword",
  bolt: "bow",
};

const STYLES: Stance[] = ["arc", "blade", "bolt"];

const BOSS_SPEED = 0.8;

let nextUid = 1;

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Places the three stance icons at random spots in the arena (in %).
 * Early on they stay near the middle; later they spread out to the edges.
 */
function placeTargets(progress: number, boss: boolean): Target[] {
  const spread = Math.min(1, 0.45 + progress * 0.55 + (boss ? 0.2 : 0));
  const minDist = 26;
  const placed: { x: number; y: number }[] = [];

  for (let tries = 0; placed.length < 3 && tries < 500; tries++) {
    const p = {
      x: 50 + (Math.random() * 2 - 1) * 40 * spread,
      y: 50 + (Math.random() * 2 - 1) * 38 * spread,
    };
    if (placed.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= minDist)) {
      placed.push(p);
    }
  }

  // fallback if random placement failed: fixed row
  while (placed.length < 3) placed.push({ x: 20 + placed.length * 30, y: 50 });

  const order = [...STYLES].sort(() => Math.random() - 0.5);
  return order.map((stance, i) => ({ stance, ...placed[i] }));
}

export function spawnAttack(
  elapsedMs: number,
  diff: Difficulty,
  lastStyle: Stance | undefined,
  boss: boolean,
): Attack {
  // estä sama hyökkäys putkeen
  const style = pick(STYLES.filter((s) => s !== lastStyle));

  const fake = Math.random() < getFakeChance(elapsedMs, diff);

  let reactionMs = getReactionWindow(elapsedMs, diff) * (boss ? BOSS_SPEED : 1);

  let feintStyle: Stance | undefined;
  let revealMs = 0;

  if (fake) {
    feintStyle = pick(STYLES.filter((s) => s !== style));
    // feintti näkyy hetken, sitten oikea tyyli paljastuu – annetaan lisäaikaa
    revealMs = Math.round(reactionMs * 0.4);
    reactionMs += revealMs;
  }

  const progress = difficultyProgress(elapsedMs);

  return {
    uid: nextUid++,
    style,
    requiredGear: GEAR_FOR[style],
    reactionMs: Math.round(reactionMs),
    feintStyle,
    revealMs,
    boss,
    targets: placeTargets(progress, boss),
    targetSize: Math.round(96 - progress * 36 - (boss ? 8 : 0)),
  };
}

/** The style currently shown to the player. */
export function shownStyle(atk: Attack, revealed: boolean): Stance {
  return atk.feintStyle && !revealed ? atk.feintStyle : atk.style;
}
