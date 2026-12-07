import { Attack, Difficulty, GearSet, Mods, Stance, Target } from "./types";
import { getReactionWindow, getFakeChance } from "./difficulty";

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
  const spread = Math.min(1, 0.6 + progress * 0.4 + (boss ? 0.2 : 0));
  // areena on ~672×340 px: etäisyys lasketaan pikseleinä, ettei kuvakkeet mene päällekkäin
  const ARENA_W = 672;
  const ARENA_H = 340;
  const minDistPx = 125;
  let placed: { x: number; y: number }[] = [];

  for (let tries = 0; placed.length < 3 && tries < 500; tries++) {
    // jumissa (huono alku) → aloitetaan alusta
    if (tries % 40 === 39) placed = [];
    const p = {
      x: 50 + (Math.random() * 2 - 1) * 40 * spread,
      y: 50 + (Math.random() * 2 - 1) * 30 * spread,
    };
    const farEnough = placed.every(
      (q) =>
        Math.hypot(
          ((q.x - p.x) / 100) * ARENA_W,
          ((q.y - p.y) / 100) * ARENA_H,
        ) >= minDistPx,
    );
    if (farEnough) placed.push(p);
  }

  // fallback if random placement failed: fixed row
  while (placed.length < 3) placed.push({ x: 20 + placed.length * 30, y: 50 });

  const order = [...STYLES].sort(() => Math.random() - 0.5);
  return order.map((stance, i) => ({ stance, ...placed[i] }));
}

/**
 * @param progress 0..1 difficulty (time-based in Endless, stage-based in the campaign)
 */
export function spawnAttack(
  progress: number,
  diff: Difficulty,
  lastStyle: Stance | undefined,
  boss: boolean,
  mods: Mods,
): Attack {
  // estä sama hyökkäys putkeen
  const style = pick(STYLES.filter((s) => s !== lastStyle));

  // bossit feinttaavat enemmän
  const fakeChance = getFakeChance(progress, diff) + (boss ? 0.1 : 0);
  const fake = Math.random() < fakeChance;

  let reactionMs =
    getReactionWindow(progress, diff) * (boss ? BOSS_SPEED : 1) +
    mods.windowBonusMs;

  let feintStyle: Stance | undefined;
  let revealMs = 0;

  if (fake) {
    feintStyle = pick(STYLES.filter((s) => s !== style));
    // feintti näkyy hetken, sitten oikea tyyli paljastuu – annetaan lisäaikaa
    revealMs = Math.round(reactionMs * mods.revealFrac);
    reactionMs += revealMs;
  }

  return {
    uid: nextUid++,
    style,
    requiredGear: GEAR_FOR[style],
    reactionMs: Math.round(reactionMs),
    feintStyle,
    revealMs,
    boss,
    targets: placeTargets(progress, boss),
    targetSize: Math.round(96 - progress * 36 - (boss ? 8 : 0) + mods.sizeBonus),
  };
}

/** The style currently shown to the player. */
export function shownStyle(atk: Attack, revealed: boolean): Stance {
  return atk.feintStyle && !revealed ? atk.feintStyle : atk.style;
}
