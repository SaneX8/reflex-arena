import { GameState, Stance, GearSet, Difficulty, ResultKind } from "./types";
import { spawnAttack, GEAR_FOR } from "./attackEngine";
import { pickHype, GOD_MODE_MS } from "./hype";
import { xpNeededFor } from "./profile";

export type Action =
  | { type: "START"; now: number; level: number; xp: number }
  | { type: "SPAWN_ATTACK"; now: number }
  | { type: "REVEAL" }
  | { type: "CLICK_TARGET"; stance: Stance; now: number }
  | { type: "SET_GEAR"; gear: GearSet; now: number }
  | { type: "SET_DIFFICULTY"; difficulty: Difficulty }
  | { type: "RESOLVE"; now: number }
  | { type: "BACK_TO_MENU" };

const BOSS_DURATION = 6000;
export const MAX_HP = 3;
/** Every N-th combo hit restores one heart. */
const HEAL_EVERY = 10;

export const initialState: GameState = {
  phase: "menu",

  difficulty: "normal",

  hp: MAX_HP,

  combo: 0,
  maxCombo: 0,

  xp: 0,
  runXp: 0,
  level: 1,

  totalAttacks: 0,
  successfulAttacks: 0,

  startTime: 0,
  endTime: 0,

  currentAttack: null,
  revealed: false,

  clickedStance: null,
  activeGear: "staff",

  attackStart: 0,

  bossActive: false,
  bossUntil: 0,
  nextBossAt: 0,

  lastReactionMs: 0,
  hype: "",
  reactionSum: 0,
  reactionCount: 0,
  bestReactionMs: 0,

  perfectStreak: 0,
  onFire: false,

  startLevel: 1,

  godModeCount: 0,
  feintsBeaten: 0,
  bossHits: 0,
  fireStart: 0,
  bestFireMs: 0,
  firstDamageAt: 0,

  lastResult: null,
  resultId: 0,

  message: "",
};

/** XP multiplier from combo: ×2 at 5, ×3 at 10, ×4 at 15+. */
export function comboMultiplier(combo: number) {
  return Math.min(4, 1 + Math.floor(combo / 5));
}

/** How many perfects in a row light the ON FIRE mode. */
export const FIRE_STREAK = 5;
const FIRE_XP_BONUS = 1.5;

export { xpNeededFor };

const MESSAGES: Record<ResultKind, string> = {
  perfect: "Perfect!",
  good: "Good",
  hit: "You got hit!",
  slow: "Too slow!",
  fooled: "Fooled by a feint!",
  wrong: "Wrong target!",
};

function succeed(
  state: GameState,
  kind: "perfect" | "good",
  reactionMs: number,
  now: number,
): GameState {
  const atk = state.currentAttack;
  const combo = state.combo + 1;

  const perfectStreak = kind === "perfect" ? state.perfectStreak + 1 : 0;
  // tuli syttyy 5 perfectistä putkeen ja sammuu vasta virheeseen
  const onFire = state.onFire || perfectStreak >= FIRE_STREAK;
  const ignited = onFire && !state.onFire;

  const xpGain = Math.round(
    (kind === "perfect" ? 150 : 100) *
      comboMultiplier(combo) *
      (onFire ? FIRE_XP_BONUS : 1),
  );

  const heal = combo % HEAL_EVERY === 0 && state.hp < MAX_HP;

  let xp = state.xp + xpGain;
  let level = state.level;
  while (xp >= xpNeededFor(level)) {
    xp -= xpNeededFor(level);
    level += 1;
  }

  return {
    ...state,
    hp: heal ? state.hp + 1 : state.hp,
    combo,
    maxCombo: Math.max(state.maxCombo, combo),
    xp,
    runXp: state.runXp + xpGain,
    level,
    successfulAttacks: state.successfulAttacks + 1,
    totalAttacks: state.totalAttacks + 1,
    phase: "telegraph",
    lastReactionMs: reactionMs,
    hype: pickHype(reactionMs),
    reactionSum: state.reactionSum + reactionMs,
    reactionCount: state.reactionCount + 1,
    bestReactionMs:
      state.bestReactionMs === 0
        ? reactionMs
        : Math.min(state.bestReactionMs, reactionMs),
    perfectStreak,
    onFire,
    fireStart: ignited ? now : state.fireStart,
    godModeCount: state.godModeCount + (reactionMs < GOD_MODE_MS ? 1 : 0),
    feintsBeaten: state.feintsBeaten + (atk?.feintStyle ? 1 : 0),
    bossHits: state.bossHits + (atk?.boss ? 1 : 0),
    lastResult: kind,
    resultId: state.resultId + 1,
    message: ignited
      ? "🔥 ON FIRE! 🔥"
      : heal
        ? `${MESSAGES[kind]} +1 ❤`
        : MESSAGES[kind],
  };
}

function fail(state: GameState, kind: "slow" | "fooled" | "wrong", now: number): GameState {
  const hp = state.hp - 1;
  const dead = hp <= 0;

  return {
    ...state,
    hp,
    combo: 0,
    perfectStreak: 0,
    onFire: false,
    fireStart: 0,
    bestFireMs: state.onFire
      ? Math.max(state.bestFireMs, now - state.fireStart)
      : state.bestFireMs,
    firstDamageAt: state.firstDamageAt || now,
    totalAttacks: state.totalAttacks + 1,
    phase: dead ? "run_end" : "telegraph",
    endTime: dead ? now : 0,
    lastResult: kind,
    resultId: state.resultId + 1,
    message: MESSAGES[kind],
  };
}

/** Called after every click/gear change: resolves the attack as soon as both are right. */
function checkInput(state: GameState, now: number): GameState {
  const atk = state.currentAttack;
  if (state.phase !== "input" || !atk) return state;

  if (
    state.clickedStance === atk.style &&
    state.activeGear === GEAR_FOR[atk.style]
  ) {
    const fraction = (now - state.attackStart) / atk.reactionMs;
    // feintissä mitataan paljastuksesta, jos pelaaja odotti sitä
    const from =
      atk.feintStyle && state.revealed
        ? state.attackStart + atk.revealMs
        : state.attackStart;
    return succeed(
      state,
      fraction < 0.5 ? "perfect" : "good",
      Math.max(0, Math.round(now - from)),
      now,
    );
  }

  return state;
}

export function gameReducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "SET_DIFFICULTY":
      return { ...state, difficulty: action.difficulty };

    case "START":
      return {
        ...initialState,
        difficulty: state.difficulty,
        phase: "telegraph",
        level: action.level,
        xp: action.xp,
        startLevel: action.level,
        startTime: action.now,
        nextBossAt: action.now + 8000 + Math.random() * 12000,
        message: "Get ready...",
      };

    case "SPAWN_ATTACK": {
      if (state.phase !== "telegraph") return state;

      const now = action.now;
      let { bossUntil, nextBossAt } = state;

      if (now >= nextBossAt && now >= bossUntil) {
        bossUntil = now + BOSS_DURATION;
        nextBossAt = bossUntil + 10000 + Math.random() * 15000;
      }

      const bossActive = now < bossUntil;

      const atk = spawnAttack(
        now - state.startTime,
        state.difficulty,
        // ei samaa hyökkäystä putkeen
        state.currentAttack?.style,
        bossActive,
      );

      return {
        ...state,
        phase: "input",
        currentAttack: atk,
        revealed: false,
        clickedStance: null,
        attackStart: now,
        bossActive,
        bossUntil,
        nextBossAt,
        message: bossActive ? "BOSS RUSH!" : "Enemy attacking!",
      };
    }

    case "REVEAL":
      if (state.phase !== "input" || state.revealed) return state;
      return { ...state, revealed: true, message: "It was a feint!" };

    case "CLICK_TARGET": {
      const atk = state.currentAttack;
      if (state.phase !== "input" || !atk) return state;
      if (state.clickedStance === action.stance) return state;

      if (action.stance !== atk.style) {
        // feintin klikkaus ennen paljastusta = huijattu, muu väärä = ohi
        const fooled = atk.feintStyle === action.stance && !state.revealed;
        return fail(state, fooled ? "fooled" : "wrong", action.now);
      }

      return checkInput({ ...state, clickedStance: action.stance }, action.now);
    }

    case "SET_GEAR":
      if (state.activeGear === action.gear) return state;
      return checkInput({ ...state, activeGear: action.gear }, action.now);

    case "RESOLVE":
      if (state.phase !== "input" || !state.currentAttack) return state;
      return fail(state, "slow", action.now);

    case "BACK_TO_MENU":
      return { ...initialState, difficulty: state.difficulty };

    default:
      return state;
  }
}
