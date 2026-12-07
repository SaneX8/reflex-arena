import { GameState } from "./types";
import { Profile } from "./profile";
import { isBossWave } from "./campaign";

/** Everything an achievement can look at, measured at a given moment. */
export type RunSnapshot = {
  state: GameState;
  profile: Profile;
  survivalMs: number;
  /** Time survived before the first heart was lost. */
  untouchedMs: number;
  /** Longest ON FIRE streak, including one still burning. */
  fireMs: number;
};

export type Achievement = {
  id: string;
  icon: string;
  name: string;
  desc: string;
  check: (s: RunSnapshot) => boolean;
};

/** Has the boss of the given act (0-based) been beaten in this campaign run? */
function bossDown(s: RunSnapshot, act: number) {
  const st = s.state;
  if (st.mode !== "campaign") return false;
  if (st.phase === "victory" || st.act > act) return true;
  return (
    st.act === act && isBossWave(st.wave) && st.bossMaxHp > 0 && st.bossHp === 0
  );
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "act_1",
    icon: "🗡️",
    name: "Cinder Fall",
    desc: "Defeat the Cinder Brute (Act I)",
    check: (s) => bossDown(s, 0),
  },
  {
    id: "act_2",
    icon: "❄️",
    name: "Thaw",
    desc: "Defeat the Frost Warden (Act II)",
    check: (s) => bossDown(s, 1),
  },
  {
    id: "campaign_win",
    icon: "🏆",
    name: "Kingslayer",
    desc: "Beat the campaign",
    check: (s) => s.state.phase === "victory",
  },
  {
    id: "campaign_insane",
    icon: "☠️",
    name: "Absolute Madness",
    desc: "Beat the campaign on Insane",
    check: (s) => s.state.phase === "victory" && s.state.difficulty === "insane",
  },
  {
    id: "flawless",
    icon: "💠",
    name: "Flawless",
    desc: "Beat the campaign without losing a heart",
    check: (s) => s.state.phase === "victory" && s.state.firstDamageAt === 0,
  },
  {
    id: "first_run",
    icon: "🎮",
    name: "First Steps",
    desc: "Finish your first run",
    check: (s) => s.profile.runs >= 1,
  },
  {
    id: "god_mode",
    icon: "⚡",
    name: "God Mode",
    desc: "React in under 220 ms",
    check: (s) => s.state.godModeCount >= 1,
  },
  {
    id: "god_mode_5",
    icon: "👁️",
    name: "Script Detected",
    desc: "5 GOD MODE reactions in one run",
    check: (s) => s.state.godModeCount >= 5,
  },
  {
    id: "combo_10",
    icon: "🔗",
    name: "Chain Reaction",
    desc: "Reach a 10 combo",
    check: (s) => s.state.maxCombo >= 10,
  },
  {
    id: "combo_25",
    icon: "⛓️",
    name: "Unbreakable",
    desc: "Reach a 25 combo",
    check: (s) => s.state.maxCombo >= 25,
  },
  {
    id: "combo_50",
    icon: "💎",
    name: "Flow State",
    desc: "Reach a 50 combo",
    check: (s) => s.state.maxCombo >= 50,
  },
  {
    id: "on_fire",
    icon: "🔥",
    name: "Heating Up",
    desc: "Go ON FIRE",
    check: (s) => s.state.onFire || s.state.bestFireMs > 0,
  },
  {
    id: "inferno",
    icon: "🌋",
    name: "Inferno",
    desc: "Stay ON FIRE for 30 seconds",
    check: (s) => s.fireMs >= 30000,
  },
  {
    id: "feint_master",
    icon: "🎭",
    name: "Can't Fool Me",
    desc: "Beat 10 feints in one run",
    check: (s) => s.state.feintsBeaten >= 10,
  },
  {
    id: "boss_slayer",
    icon: "👹",
    name: "Boss Slayer",
    desc: "Land 10 hits during boss rushes in one run",
    check: (s) => s.state.bossHits >= 10,
  },
  {
    id: "survive_60",
    icon: "⏱️",
    name: "Survivor",
    desc: "Survive 60 seconds",
    check: (s) => s.survivalMs >= 60000,
  },
  {
    id: "survive_180",
    icon: "🏃",
    name: "Marathon",
    desc: "Survive 3 minutes",
    check: (s) => s.survivalMs >= 180000,
  },
  {
    id: "untouchable",
    icon: "🛡️",
    name: "Untouchable",
    desc: "Survive 60 seconds without losing a heart",
    check: (s) => s.untouchedMs >= 60000,
  },
  {
    id: "insane_60",
    icon: "💀",
    name: "Certified Insane",
    desc: "Survive 60 seconds on Insane",
    check: (s) => s.state.difficulty === "insane" && s.survivalMs >= 60000,
  },
  {
    id: "level_10",
    icon: "🥈",
    name: "Veteran",
    desc: "Reach Combat Reflex 10",
    check: (s) => s.state.level >= 10,
  },
  {
    id: "level_25",
    icon: "🥇",
    name: "Legend",
    desc: "Reach Combat Reflex 25",
    check: (s) => s.state.level >= 25,
  },
  {
    id: "runs_25",
    icon: "📅",
    name: "Dedicated",
    desc: "Play 25 runs",
    check: (s) => s.profile.runs >= 25,
  },
];

export const ACHIEVEMENT_BY_ID = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a]),
);

export function snapshot(
  state: GameState,
  profile: Profile,
  now: number,
): RunSnapshot {
  const end = state.endTime || now;
  return {
    state,
    profile,
    survivalMs: end - state.startTime,
    untouchedMs: (state.firstDamageAt || end) - state.startTime,
    fireMs: Math.max(
      state.bestFireMs,
      state.onFire && state.fireStart ? now - state.fireStart : 0,
    ),
  };
}

/** Ids of achievements that are met but not yet unlocked. */
export function newlyEarned(s: RunSnapshot): string[] {
  return ACHIEVEMENTS.filter(
    (a) => !s.profile.achievements[a.id] && a.check(s),
  ).map((a) => a.id);
}
