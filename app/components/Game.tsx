"use client";

import { useEffect, useReducer } from "react";
import { gameReducer, initialState } from "@/lib/gameReducer";
import { shownStyle } from "@/lib/attackEngine";
import { GearSet } from "@/lib/types";
import HUD from "./HUD";
import ReactionBar from "./ReactionBar";
import Instructions from "./Instructions";
import ChoiceButtons from "./GearButtons";
import Particles from "./Particles";
import RunEnd from "./RunEnd";
import TargetArena, {
  STYLE_COLORS,
  STYLE_ICONS,
  HitPopup,
} from "./TargetArena";
import { play } from "@/lib/sound";
import { music } from "@/lib/music";
import { difficultyProgress } from "@/lib/difficulty";

const GEAR_KEYS: Record<string, GearSet> = { a: "staff", s: "sword", d: "bow" };


export default function Game() {
  const [state, dispatch] = useReducer(gameReducer, initialState);

  // ---------------- SPAWN ----------------

  useEffect(() => {
    if (state.phase !== "telegraph") return;
    const t = setTimeout(
      () => dispatch({ type: "SPAWN_ATTACK", now: Date.now() }),
      state.bossActive ? 200 : 600,
    );
    return () => clearTimeout(t);
  }, [state.phase, state.bossActive]);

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

  const running = state.phase === "telegraph" || state.phase === "input";

  useEffect(() => {
    if (!running) return;
    music().start();
    return () => music().stop();
  }, [running]);

  useEffect(() => {
    if (!state.attackStart) return;
    music().setIntensity(
      difficultyProgress(state.attackStart - state.startTime),
      state.bossActive,
    );
  }, [state.attackStart, state.startTime, state.bossActive]);

  // ---------------- SOUND ----------------

  useEffect(() => {
    if (state.resultId === 0 || !state.lastResult) return;
    // sävel nousee comboa kohti
    const rate = 1 + Math.min(state.combo, 20) * 0.025;
    if (state.lastResult === "perfect") play("perfect", 0.7, rate);
    else if (state.lastResult === "good") play("block", 0.6, rate);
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
      } else if (k === " " || k === "enter") {
        if (state.phase === "menu" || state.phase === "run_end") {
          e.preventDefault();
          dispatch({ type: "START", now: Date.now() });
        }
      }
    };

    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [state.phase]);

  // ---------------- MENU ----------------

  if (state.phase === "menu") {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center gap-8 bg-gradient-to-br from-indigo-950 via-black to-purple-950 text-white p-6">
        <h1 className="text-5xl font-bold tracking-wide drop-shadow-[0_0_15px_rgba(168,85,247,0.8)]">
          Reflex Arena
        </h1>

        <div className="flex gap-3">
          {(["chill", "normal", "insane"] as const).map((d) => (
            <button
              key={d}
              onClick={() => dispatch({ type: "SET_DIFFICULTY", difficulty: d })}
              className={`px-5 py-2 rounded-xl border font-semibold transition ${
                state.difficulty === d
                  ? "bg-purple-500 text-white border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.8)]"
                  : "bg-white/5 border-white/20 hover:bg-white/10"
              }`}
            >
              {d.toUpperCase()}
            </button>
          ))}
        </div>

        <Instructions />

        <button
          onClick={() => dispatch({ type: "START", now: Date.now() })}
          className="px-10 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-lg font-semibold shadow-lg"
        >
          Start Run <span className="text-sm opacity-70">(Space)</span>
        </button>
      </div>
    );
  }

  // ---------------- RUN COMPLETE ----------------

  if (state.phase === "run_end") {
    return (
      <RunEnd
        state={state}
        onRetry={() => dispatch({ type: "START", now: Date.now() })}
        onMenu={() => dispatch({ type: "BACK_TO_MENU" })}
      />
    );
  }

  // ---------------- RUNNING ----------------

  const hue = (state.totalAttacks * 23) % 360;

  const background = state.bossActive
    ? "linear-gradient(135deg, #7f1d1d, #000 50%, #581c87)"
    : `linear-gradient(135deg, hsl(${hue},60%,25%), hsl(${hue + 60},60%,12%))`;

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

      <div
        key={`${state.resultId}-${atk?.uid ?? "idle"}`}
        className={`w-64 h-24 flex items-center justify-center gap-3 text-3xl font-bold rounded-2xl bg-gradient-to-br animate-fadeIn ${
          shown
            ? STYLE_COLORS[shown]
            : "from-neutral-700 to-neutral-900 text-white/40"
        } ${wasHit && !shown ? "animate-shake" : ""}`}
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

      <button
        onClick={() => dispatch({ type: "BACK_TO_MENU" })}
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
