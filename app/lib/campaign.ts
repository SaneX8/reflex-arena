import { Mods, PerkId, GameState } from "./types";

/** Normal waves per act; the wave after these is the boss. */
export const WAVES_PER_ACT = 4;

export type Act = {
  numeral: string;
  name: string;
  boss: string;
  bossIcon: string;
  /** attacks per normal wave */
  waveSize: number;
  bossHp: number;
  /** arena background (campaign ignores the player's theme) */
  background: (step: number) => string;
};

export const ACTS: Act[] = [
  {
    numeral: "I",
    name: "Ember Outskirts",
    boss: "Cinder Brute",
    bossIcon: "👹",
    waveSize: 6,
    bossHp: 10,
    background: (step) => {
      const l = 20 + (step % 4) * 2;
      return `radial-gradient(ellipse at bottom, hsl(18,85%,${l}%), #2a0606 60%, #0c0202)`;
    },
  },
  {
    numeral: "II",
    name: "Frozen Citadel",
    boss: "Frost Warden",
    bossIcon: "🧊",
    waveSize: 8,
    bossHp: 14,
    background: (step) => {
      const hue = 190 + (step % 6) * 5;
      return `linear-gradient(160deg, hsl(${hue},65%,30%), hsl(220,70%,12%) 70%)`;
    },
  },
  {
    numeral: "III",
    name: "The Hollow Throne",
    boss: "The Hollow King",
    bossIcon: "👑",
    waveSize: 10,
    bossHp: 18,
    background: (step) => {
      const hue = 270 + (step % 5) * 8;
      return `radial-gradient(circle at center, hsl(${hue},65%,17%), #000 70%)`;
    },
  },
];

export const TOTAL_STAGES = ACTS.length * (WAVES_PER_ACT + 1);

/** 0-based index of a stage across the whole campaign. */
export function stageIndex(act: number, wave: number) {
  return act * (WAVES_PER_ACT + 1) + wave;
}

/** Campaign difficulty 0..1: ramps from the first wave to the final boss. */
export function campaignProgress(act: number, wave: number) {
  return stageIndex(act, wave) / (TOTAL_STAGES - 1);
}

export function isBossWave(wave: number) {
  return wave === WAVES_PER_ACT;
}

export function waveBanner(act: number, wave: number) {
  const a = ACTS[act];
  if (isBossWave(wave)) return `${a.bossIcon} ${a.boss.toUpperCase()}`;
  if (wave === 0) return `ACT ${a.numeral} · ${a.name.toUpperCase()}`;
  return `WAVE ${wave + 1}`;
}

// ---------------- PERKS ----------------

export const BASE_MODS: Mods = {
  windowBonusMs: 0,
  sizeBonus: 0,
  healEvery: 10,
  revealFrac: 0.4,
  bossDmgBonus: 0,
  xpMult: 1,
  fireStreak: 5,
  perfectFrac: 0.5,
};

export type Perk = {
  id: PerkId;
  icon: string;
  name: string;
  desc: string;
  /** how many times it can be taken */
  max: number;
  apply: (s: GameState) => Partial<GameState>;
};

export const PERKS: Perk[] = [
  {
    id: "iron_heart",
    icon: "❤️",
    name: "Iron Heart",
    desc: "+1 max heart and heal 1",
    max: 2,
    apply: (s) => ({ maxHp: s.maxHp + 1, hp: s.hp + 1 }),
  },
  {
    id: "second_wind",
    icon: "💚",
    name: "Second Wind",
    desc: "Heal to full hearts",
    max: 99,
    apply: (s) => ({ hp: s.maxHp }),
  },
  {
    id: "slow_time",
    icon: "⏳",
    name: "Slow Time",
    desc: "+120 ms to every reaction window",
    max: 3,
    apply: (s) => ({
      mods: { ...s.mods, windowBonusMs: s.mods.windowBonusMs + 120 },
    }),
  },
  {
    id: "steady_hands",
    icon: "🎯",
    name: "Steady Hands",
    desc: "Stance icons are 15 px bigger",
    max: 2,
    apply: (s) => ({ mods: { ...s.mods, sizeBonus: s.mods.sizeBonus + 15 } }),
  },
  {
    id: "bloodthirst",
    icon: "🩸",
    name: "Bloodthirst",
    desc: "Heal a heart every 5 combo (instead of 10)",
    max: 1,
    apply: (s) => ({ mods: { ...s.mods, healEvery: 5 } }),
  },
  {
    id: "sharp_eye",
    icon: "👁️",
    name: "Sharp Eye",
    desc: "Feints reveal themselves much sooner",
    max: 1,
    apply: (s) => ({ mods: { ...s.mods, revealFrac: 0.22 } }),
  },
  {
    id: "heavy_hitter",
    icon: "🔨",
    name: "Heavy Hitter",
    desc: "+1 damage to bosses on every hit",
    max: 2,
    apply: (s) => ({
      mods: { ...s.mods, bossDmgBonus: s.mods.bossDmgBonus + 1 },
    }),
  },
  {
    id: "scholar",
    icon: "📚",
    name: "Scholar",
    desc: "+50% XP",
    max: 2,
    apply: (s) => ({ mods: { ...s.mods, xpMult: s.mods.xpMult + 0.5 } }),
  },
  {
    id: "kindling",
    icon: "🔥",
    name: "Kindling",
    desc: "ON FIRE needs only 3 perfects in a row",
    max: 1,
    apply: (s) => ({ mods: { ...s.mods, fireStreak: 3 } }),
  },
  {
    id: "shield",
    icon: "🛡️",
    name: "Shield",
    desc: "Block your next mistake",
    max: 99,
    apply: (s) => ({ shields: s.shields + 1 }),
  },
  {
    id: "perfectionist",
    icon: "✨",
    name: "Perfectionist",
    desc: "Perfect window grows from 50% to 65%",
    max: 1,
    apply: (s) => ({ mods: { ...s.mods, perfectFrac: 0.65 } }),
  },
];

export const PERK_BY_ID = Object.fromEntries(PERKS.map((p) => [p.id, p])) as Record<
  PerkId,
  Perk
>;

/** Three different perks the player can still take. */
export function rollPerks(s: GameState): PerkId[] {
  const pool = PERKS.filter((p) => {
    const taken = s.perks.filter((id) => id === p.id).length;
    if (taken >= p.max) return false;
    // ei tarjota parannusta täysillä sydämillä
    if (p.id === "second_wind" && s.hp >= s.maxHp) return false;
    return true;
  }).map((p) => p.id);

  const out: PerkId[] = [];
  while (out.length < 3 && pool.length > 0) {
    const i = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}
