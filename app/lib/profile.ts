"use client";

import { useSyncExternalStore } from "react";
import type { Difficulty } from "./types";

/**
 * Persistent player profile (localStorage): lifetime XP, run count,
 * unlocked achievements and the chosen arena theme.
 * Exposed as an external store so components can subscribe with useProfile().
 */

export type ThemeId = "classic" | "inferno" | "frost" | "void" | "gold";

export type Profile = {
  totalXp: number;
  runs: number;
  /** achievement id → unlock timestamp */
  achievements: Record<string, number>;
  theme: ThemeId;
  /** times the campaign has been beaten (Endless unlocks at 1) */
  campaignWins: number;
  /** difficulties the campaign has been beaten on */
  wonOn: Partial<Record<Difficulty, boolean>>;
  /** furthest campaign stage reached per difficulty (0-based stage index) */
  bestStage: Partial<Record<Difficulty, number>>;
  /** startTime of the last run already added to totalXp (prevents double counting). */
  lastSavedRun: number;
};

const KEY = "reflex-arena-profile";

const DEFAULT: Profile = {
  totalXp: 0,
  runs: 0,
  achievements: {},
  theme: "classic",
  campaignWins: 0,
  wonOn: {},
  bestStage: {},
  lastSavedRun: 0,
};

let cache: Profile | null = null;
const listeners = new Set<() => void>();

export function getProfile(): Profile {
  if (cache) return cache;
  if (typeof window === "undefined") return DEFAULT;
  try {
    cache = { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    cache = DEFAULT;
  }
  return cache!;
}

function save(p: Profile) {
  cache = p;
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // storage unavailable – keep in memory only
  }
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useProfile(): Profile {
  return useSyncExternalStore(subscribe, getProfile, () => DEFAULT);
}

// ---------------- LEVELS ----------------

export function xpNeededFor(level: number) {
  return level * level * 100;
}

/** Splits lifetime XP into level + progress inside that level. */
export function levelInfo(totalXp: number) {
  let level = 1;
  let xp = totalXp;
  while (xp >= xpNeededFor(level)) {
    xp -= xpNeededFor(level);
    level += 1;
  }
  return { level, xp, needed: xpNeededFor(level) };
}

// ---------------- MUTATIONS ----------------

export type CampaignResult = {
  difficulty: Difficulty;
  stage: number;
  won: boolean;
};

/** Adds a finished (or abandoned) run to the profile. Safe to call twice. */
export function commitRun(
  runId: number,
  runXp: number,
  campaign?: CampaignResult,
) {
  const p = getProfile();
  if (!runId || p.lastSavedRun === runId) return;

  const next: Profile = {
    ...p,
    totalXp: p.totalXp + runXp,
    runs: p.runs + 1,
    lastSavedRun: runId,
  };

  if (campaign) {
    const d = campaign.difficulty;
    next.bestStage = {
      ...p.bestStage,
      [d]: Math.max(p.bestStage[d] ?? 0, campaign.stage),
    };
    if (campaign.won) {
      next.campaignWins = p.campaignWins + 1;
      next.wonOn = { ...p.wonOn, [d]: true };
    }
  }

  save(next);
}

/** Unlocks the given achievements; returns only the ones that were new. */
export function unlockAchievements(ids: string[], now: number): string[] {
  const p = getProfile();
  const fresh = ids.filter((id) => !p.achievements[id]);
  if (fresh.length === 0) return [];
  const achievements = { ...p.achievements };
  fresh.forEach((id) => (achievements[id] = now));
  save({ ...p, achievements });
  return fresh;
}

export function setTheme(theme: ThemeId) {
  save({ ...getProfile(), theme });
}
