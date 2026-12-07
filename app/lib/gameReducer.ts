import {
  GameState,
  Stance,
  GearSet,
  Difficulty,
  ResultKind,
  Mode,
  PerkId,
} from "./types";
import { spawnAttack, GEAR_FOR } from "./attackEngine";
import { pickHype, GOD_MODE_MS } from "./hype";
import { xpNeededFor } from "./profile";
import { difficultyProgress } from "./difficulty";
import {
  ACTS,
  BASE_MODS,
  PERK_BY_ID,
  campaignProgress,
  isBossWave,
  rollPerks,
  waveBanner,
} from "./campaign";

export type Action =
  | { type: "START"; now: number; level: number; xp: number; mode: Mode }
  | { type: "SPAWN_ATTACK"; now: number }
  | { type: "REVEAL" }
  | { type: "CLICK_TARGET"; stance: Stance; now: number }
  | { type: "SET_GEAR"; gear: GearSet; now: number }
  | { type: "SET_DIFFICULTY"; difficulty: Difficulty }
  | { type: "SET_MODE"; mode: Mode }
  | { type: "RESOLVE"; now: number }
  | { type: "PICK_PERK"; perk: PerkId }
  | { type: "BACK_TO_MENU" };

/** Endless mode: random boss rushes last this long. */
const BOSS_DURATION = 6000;
export const MAX_HP = 3;
const FIRE_XP_BONUS = 1.5;
/** XP bonus for beating the campaign, per difficulty. */
const VICTORY_XP: Record<Difficulty, number> = {
  chill: 1500,
  normal: 3000,
  insane: 6000,
};

export const initialState: GameState = {
  phase: "menu",
  mode: "campaign",

  difficulty: "normal",

  hp: MAX_HP,
  maxHp: MAX_HP,
  shields: 0,

  act: 0,
  wave: 0,
  waveAttacks: 0,
  bossHp: 0,
  bossMaxHp: 0,
  banner: "",
  perkChoices: [],
  perks: [],
  mods: BASE_MODS,
  progress: 0,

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

export { xpNeededFor };

const MESSAGES: Record<ResultKind, string> = {
  perfect: "Perfect!",
  good: "Good",
  hit: "You got hit!",
  slow: "Too slow!",
  fooled: "Fooled by a feint!",
  wrong: "Wrong target!",
  blocked: "🛡️ Blocked!",
};

/** Adds XP and rolls levels over. */
function addXp(state: GameState, gain: number) {
  let xp = state.xp + gain;
  let level = state.level;
  while (xp >= xpNeededFor(level)) {
    xp -= xpNeededFor(level);
    level += 1;
  }
  return { xp, level, runXp: state.runXp + gain };
}

// ---------------- CAMPAIGN FLOW ----------------

/**
 * After every resolved attack in the campaign: count it towards the wave and
 * move to the perk screen / victory when the wave or boss is done.
 */
function advanceCampaign(state: GameState, now: number): GameState {
  if (state.mode !== "campaign" || state.phase !== "telegraph") return state;

  const s = { ...state, waveAttacks: state.waveAttacks + 1 };
  const act = ACTS[s.act];

  if (isBossWave(s.wave)) {
    if (s.bossHp > 0) return s;

    // boss kaatui
    if (s.act === ACTS.length - 1) {
      return {
        ...s,
        ...addXp(s, VICTORY_XP[s.difficulty]),
        phase: "victory",
        endTime: now,
        bossActive: false,
        message: "VICTORY!",
      };
    }

    const healed = { ...s, hp: Math.min(s.maxHp, s.hp + 1) };
    return {
      ...healed,
      phase: "perk",
      bossActive: false,
      perkChoices: rollPerks(healed),
      message: `${act.boss} defeated! +1 ❤`,
    };
  }

  if (s.waveAttacks >= act.waveSize) {
    return {
      ...s,
      phase: "perk",
      perkChoices: rollPerks(s),
      message: `Wave ${s.wave + 1} cleared!`,
    };
  }

  return s;
}

/** Starts the next wave (or the next act) after a perk is picked. */
function nextWave(state: GameState): GameState {
  let { act, wave } = state;
  if (isBossWave(wave)) {
    act += 1;
    wave = 0;
  } else {
    wave += 1;
  }

  const boss = isBossWave(wave);
  return {
    ...state,
    act,
    wave,
    waveAttacks: 0,
    bossHp: boss ? ACTS[act].bossHp : 0,
    bossMaxHp: boss ? ACTS[act].bossHp : 0,
    bossActive: boss,
    banner: waveBanner(act, wave),
    phase: "telegraph",
    currentAttack: null,
    lastResult: null,
    perkChoices: [],
    message: "",
  };
}

// ---------------- RESULTS ----------------

function succeed(
  state: GameState,
  kind: "perfect" | "good",
  reactionMs: number,
  now: number,
): GameState {
  const atk = state.currentAttack;
  const { mods } = state;
  const combo = state.combo + 1;

  const perfectStreak = kind === "perfect" ? state.perfectStreak + 1 : 0;
  // tuli syttyy N perfectistä putkeen ja sammuu vasta virheeseen
  const onFire = state.onFire || perfectStreak >= mods.fireStreak;
  const ignited = onFire && !state.onFire;

  const xpGain = Math.round(
    (kind === "perfect" ? 150 : 100) *
      comboMultiplier(combo) *
      (onFire ? FIRE_XP_BONUS : 1) *
      mods.xpMult,
  );

  const heal = combo % mods.healEvery === 0 && state.hp < state.maxHp;

  // kampanjan boss ottaa vahinkoa osumista
  const bossDmg =
    state.mode === "campaign" && atk?.boss
      ? (kind === "perfect" ? 2 : 1) + mods.bossDmgBonus + (onFire ? 1 : 0)
      : 0;

  const next: GameState = {
    ...state,
    ...addXp(state, xpGain),
    hp: heal ? state.hp + 1 : state.hp,
    bossHp: Math.max(0, state.bossHp - bossDmg),
    combo,
    maxCombo: Math.max(state.maxCombo, combo),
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
      : bossDmg
        ? `${MESSAGES[kind]} −${bossDmg} HP`
        : heal
          ? `${MESSAGES[kind]} +1 ❤`
          : MESSAGES[kind],
  };

  return advanceCampaign(next, now);
}

function fail(
  state: GameState,
  kind: "slow" | "fooled" | "wrong",
  now: number,
): GameState {
  // Shield-perkki torjuu virheen kokonaan
  if (state.shields > 0) {
    return advanceCampaign(
      {
        ...state,
        shields: state.shields - 1,
        totalAttacks: state.totalAttacks + 1,
        phase: "telegraph",
        lastResult: "blocked",
        resultId: state.resultId + 1,
        message: MESSAGES.blocked,
      },
      now,
    );
  }

  const hp = state.hp - 1;
  const dead = hp <= 0;

  const next: GameState = {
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

  return dead ? next : advanceCampaign(next, now);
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
      fraction < state.mods.perfectFrac ? "perfect" : "good",
      Math.max(0, Math.round(now - from)),
      now,
    );
  }

  return state;
}

// ---------------- REDUCER ----------------

export function gameReducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "SET_DIFFICULTY":
      return { ...state, difficulty: action.difficulty };

    case "SET_MODE":
      return { ...state, mode: action.mode };

    case "START": {
      const campaign = action.mode === "campaign";
      return {
        ...initialState,
        mode: action.mode,
        difficulty: state.difficulty,
        phase: "telegraph",
        level: action.level,
        xp: action.xp,
        startLevel: action.level,
        startTime: action.now,
        nextBossAt: action.now + 8000 + Math.random() * 12000,
        banner: campaign ? waveBanner(0, 0) : "ENDLESS",
        message: "Get ready...",
      };
    }

    case "SPAWN_ATTACK": {
      if (state.phase !== "telegraph") return state;

      const now = action.now;
      let { bossUntil, nextBossAt } = state;
      let bossActive: boolean;
      let progress: number;

      if (state.mode === "campaign") {
        progress = campaignProgress(state.act, state.wave);
        bossActive = isBossWave(state.wave);
      } else {
        progress = difficultyProgress(now - state.startTime);
        if (now >= nextBossAt && now >= bossUntil) {
          bossUntil = now + BOSS_DURATION;
          nextBossAt = bossUntil + 10000 + Math.random() * 15000;
        }
        bossActive = now < bossUntil;
      }

      const atk = spawnAttack(
        progress,
        state.difficulty,
        // ei samaa hyökkäystä putkeen
        state.currentAttack?.style,
        bossActive,
        state.mods,
      );

      return {
        ...state,
        phase: "input",
        currentAttack: atk,
        revealed: false,
        clickedStance: null,
        attackStart: now,
        progress,
        bossActive,
        bossUntil,
        nextBossAt,
        banner: "",
        message:
          state.mode === "campaign" && bossActive
            ? `${ACTS[state.act].boss} attacks!`
            : bossActive
              ? "BOSS RUSH!"
              : "Enemy attacking!",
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

    case "PICK_PERK": {
      if (state.phase !== "perk" || !state.perkChoices.includes(action.perk)) {
        return state;
      }
      const perk = PERK_BY_ID[action.perk];
      const withPerk: GameState = {
        ...state,
        ...perk.apply(state),
        perks: [...state.perks, perk.id],
      };
      return nextWave(withPerk);
    }

    case "BACK_TO_MENU":
      return { ...initialState, difficulty: state.difficulty, mode: state.mode };

    default:
      return state;
  }
}
