"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { gameReducer, initialState } from "@/lib/gameReducer";
import { GameState, GearSet, Mode } from "@/lib/types";
import { shownStyle } from "@/lib/attackEngine";
import HUD from "./HUD";
import ReactionBar from "./ReactionBar";
import Menu from "./Menu";
import ChoiceButtons from "./GearButtons";
import Particles from "./Particles";
import RunEnd from "./RunEnd";
import PerkPick from "./PerkPick";
import TargetArena, {
  STYLE_COLORS,
  STYLE_ICONS,
  HitPopup,
} from "./TargetArena";
import { play } from "@/lib/sound";
import { music } from "@/lib/music";
import {
  commitRun,
  getProfile,
  levelInfo,
  unlockAchievements,
  useProfile,
} from "@/lib/profile";
import { ACHIEVEMENT_BY_ID, newlyEarned, snapshot } from "@/lib/achievements";
import { pushToast } from "@/lib/toasts";
import { THEMES, THEME_BY_ID, DIFFICULTY_UNLOCK } from "@/lib/themes";
import { ACTS, stageIndex } from "@/lib/campaign";

const GEAR_KEYS: Record<string, GearSet> = { a: "staff", s: "sword", d: "bow" };

/**
 * Saves run XP to the profile (when the run is over) and unlocks any
 * achievements the run has earned so far, with a toast for each.
 */
function saveProgress(state: GameState, runOver: boolean) {
  if (!state.startTime) return;
  const now = Date.now();
  if (runOver) {
    commitRun(
      state.startTime,
      state.runXp,
      state.mode === "campaign"
        ? {
            difficulty: state.difficulty,
            stage: stageIndex(state.act, state.wave),
            won: state.phase === "victory",
          }
        : undefined,
    );
  }

  const fresh = unlockAchievements(
    newlyEarned(snapshot(state, getProfile(), now)),
    now,
  );
  fresh.forEach((id, i) => {
    const a = ACHIEVEMENT_BY_ID[id];
    pushToast(a.icon, "Achievement unlocked", a.name);
    if (i === 0) play("perfect", 0.5, 1.4);
  });
}

export default function Game() {
  const [state, dispatch] = useReducer(gameReducer, initialState);
  const profile = useProfile();

  const startRun = useCallback((mode: Mode) => {
    const p = getProfile();
    const { level, xp } = levelInfo(p.totalXp);
    // Endless aukeaa vasta kun kampanja on läpäisty
    const allowed: Mode = mode === "endless" && p.campaignWins === 0 ? "campaign" : mode;
    dispatch({ type: "START", now: Date.now(), level, xp, mode: allowed });
  }, []);

  const runOver = state.phase === "run_end" || state.phase === "victory";

  // ---------------- PROGRESS & ACHIEVEMENTS ----------------

  useEffect(() => {
    if (state.phase === "menu") return;
    saveProgress(state, runOver);
  }, [state, runOver]);

  // level up -toast, ja kerrotaan mitä aukesi
  const prevLevel = useRef(0);
  useEffect(() => {
    const prev = prevLevel.current;
    prevLevel.current = state.level;
    if (state.phase === "menu" || prev === 0 || state.level <= prev) return;

    const unlocked = [
      ...THEMES.filter((t) => t.unlockLevel === state.level).map(
        (t) => `${t.name} theme`,
      ),
      ...Object.entries(DIFFICULTY_UNLOCK)
        .filter(([, lvl]) => lvl === state.level)
        .map(([d]) => `${d.toUpperCase()} difficulty`),
    ];
    pushToast(
      "⬆️",
      `Combat Reflex ${state.level}!`,
      unlocked.length ? `Unlocked: ${unlocked.join(", ")}` : "Level up",
    );
  }, [state.level, state.phase]);

  // ---------------- SPAWN ----------------

  useEffect(() => {
    if (state.phase !== "telegraph") return;
    const t = setTimeout(
      () => dispatch({ type: "SPAWN_ATTACK", now: Date.now() }),
      // banneri (uusi aalto / boss) saa hetken näkyä
      state.banner ? 1700 : state.bossActive ? 300 : 600,
    );
    return () => clearTimeout(t);
  }, [state.phase, state.bossActive, state.banner]);

  // ---------------- RESOLVE TIMER ----------------

  const atk = state.phase === "input" ? state.currentAttack : null;

  useEffect(() => {
    if (!atk) return;
    const t = setTimeout(
      () => dispatch({ type: "RESOLVE", now: Date.now() }),
      atk.reactionMs,
    );
    return () => clearTimeout(t);
  }, [atk]);

  // ---------------- FEINT REVEAL ----------------

  useEffect(() => {
    if (!atk?.feintStyle) return;
    const t = setTimeout(() => dispatch({ type: "REVEAL" }), atk.revealMs);
    return () => clearTimeout(t);
  }, [atk]);

  // ---------------- MUSIC ----------------

  const running =
    state.phase === "telegraph" ||
    state.phase === "input" ||
    state.phase === "perk";

  useEffect(() => {
    if (!running) return;
    music().start();
    return () => music().stop();
  }, [running]);

  useEffect(() => {
    if (!state.attackStart) return;
    music().setIntensity(state.progress, state.bossActive);
  }, [state.attackStart, state.progress, state.bossActive]);

  // ---------------- SOUND ----------------

  useEffect(() => {
    if (state.resultId === 0 || !state.lastResult) return;
    // sävel nousee comboa kohti
    const rate = 1 + Math.min(state.combo, 20) * 0.025;
    if (state.lastResult === "perfect") play("perfect", 0.7, rate);
    else if (state.lastResult === "good" || state.lastResult === "blocked")
      play("block", 0.6, rate);
    else play("hit", 0.7);
  }, [state.resultId, state.lastResult, state.combo]);

  useEffect(() => {
    music().setFire(state.onFire);
  }, [state.onFire]);

  // ---------------- KEYBOARD ----------------

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();

      if (GEAR_KEYS[k]) {
        play("equip", 0.4);
        dispatch({ type: "SET_GEAR", gear: GEAR_KEYS[k], now: Date.now() });
      } else if (state.phase === "perk" && ["1", "2", "3"].includes(k)) {
        const perk = state.perkChoices[Number(k) - 1];
        if (perk) dispatch({ type: "PICK_PERK", perk });
      } else if (k === " " || k === "enter") {
        if (state.phase === "menu" || runOver) {
          e.preventDefault();
          startRun(state.mode);
        }
      }
    };

    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [state.phase, state.mode, state.perkChoices, runOver, startRun]);

  // ---------------- MENU ----------------

  if (state.phase === "menu") {
    return (
      <Menu
        difficulty={state.difficulty}
        mode={state.mode}
        onDifficulty={(d) => dispatch({ type: "SET_DIFFICULTY", difficulty: d })}
        onMode={(m) => dispatch({ type: "SET_MODE", mode: m })}
        onStart={() => startRun(state.mode)}
      />
    );
  }

  // ---------------- RUN COMPLETE ----------------

  if (runOver) {
    return (
      <RunEnd
        state={state}
        onRetry={() => startRun(state.mode)}
        onMenu={() => dispatch({ type: "BACK_TO_MENU" })}
      />
    );
  }

  // ---------------- RUNNING ----------------

  const theme = THEME_BY_ID[profile.theme] ?? THEMES[0];

  const background =
    state.mode === "campaign"
      ? ACTS[state.act].background(state.totalAttacks)
      : state.bossActive
        ? "linear-gradient(135deg, #7f1d1d, #000 50%, #581c87)"
        : theme.background(state.totalAttacks);

  const shown = atk ? shownStyle(atk, state.revealed) : null;

  // reaktioaika-popup osutun kuvakkeen kohdalle
  const hitTarget =
    state.phase === "telegraph" &&
    (state.lastResult === "perfect" || state.lastResult === "good")
      ? state.currentAttack?.targets.find(
          (t) => t.stance === state.currentAttack?.style,
        )
      : undefined;
  const popup: HitPopup | null = hitTarget
    ? {
        id: state.resultId,
        ms: state.lastReactionMs,
        hype: state.hype,
        x: hitTarget.x,
        y: hitTarget.y,
      }
    : null;
  const wasHit =
    state.lastResult === "slow" ||
    state.lastResult === "fooled" ||
    state.lastResult === "wrong" ||
    state.lastResult === "hit";

  return (
    <div
      className="min-h-screen w-full relative flex flex-col items-center justify-center gap-4 text-white p-6 transition-[background] duration-500"
      style={{ background }}
    >
      {state.bossActive && (
        <div className="absolute inset-0 bg-red-500 opacity-10 animate-pulse pointer-events-none" />
      )}

      {state.onFire && (
        <div className="absolute inset-0 fire-glow pointer-events-none" />
      )}

      <HUD state={state} />

      {/* aallon / bossin aloitusbanneri */}
      {state.banner && state.phase === "telegraph" && (
        <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none">
          <div
            key={state.banner}
            className="animate-fadeIn rounded-3xl bg-black/70 px-10 py-6 text-center text-4xl font-black tracking-wider text-white shadow-[0_0_40px_rgba(0,0,0,0.8)]"
          >
            {state.banner}
          </div>
        </div>
      )}

      {state.phase === "perk" ? (
        <PerkPick
          state={state}
          onPick={(perk) => dispatch({ type: "PICK_PERK", perk })}
        />
      ) : (
        <>
        <div
          key={`${state.resultId}-${atk?.uid ?? "idle"}`}
          className={`w-64 h-24 flex items-center justify-center gap-3 text-3xl font-bold rounded-2xl bg-gradient-to-br animate-fadeIn ${
            shown
              ? STYLE_COLORS[shown]
              : "from-neutral-700 to-neutral-900 text-white/40"
          } ${wasHit && !shown ? "animate-shake" : ""} ${
            atk?.feintStyle && !state.revealed ? "feint-tell" : ""
          }`}
        >
          {shown ? `${STYLE_ICONS[shown]} ${shown.toUpperCase()}` : "• • •"}
        </div>

        <div className="w-full max-w-md h-4">
          {atk && (
            <ReactionBar
              key={atk.uid}
              durationMs={atk.reactionMs}
              bossActive={state.bossActive}
            />
          )}
        </div>

        <div className="h-7 text-xl font-semibold">{state.message}</div>

        <TargetArena
          attack={atk}
          clicked={state.clickedStance}
          popup={popup}
          onClick={(stance) =>
            dispatch({ type: "CLICK_TARGET", stance, now: Date.now() })
          }
        />

        <ChoiceButtons<GearSet>
          label="Gear"
          options={[
            { value: "staff", key: "A" },
            { value: "sword", key: "S" },
            { value: "bow", key: "D" },
          ]}
          active={state.activeGear}
          onSelect={(g) => {
            play("equip", 0.4);
            dispatch({ type: "SET_GEAR", gear: g, now: Date.now() });
          }}
        />
        </>
      )}

      <button
        onClick={() => {
          // keskeytetynkin runin XP tallentuu
          saveProgress(state, true);
          dispatch({ type: "BACK_TO_MENU" });
        }}
        className="text-xs underline text-gray-300 hover:text-white mt-4"
      >
        Leave Run
      </button>

      {state.lastResult === "perfect" && state.phase === "telegraph" && (
        <Particles trigger={state.resultId} />
      )}
    </div>
  );
}
