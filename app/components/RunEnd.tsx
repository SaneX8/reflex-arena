"use client";

import { useEffect, useState } from "react";
import { GameState } from "@/lib/types";
import { useProfile } from "@/lib/profile";
import { ACHIEVEMENTS } from "@/lib/achievements";
import { ACTS, isBossWave } from "@/lib/campaign";

/** reaction = best single reaction in ms (0 = none yet, lower is better). */
type Best = { combo: number; survival: number; xp: number; reaction: number };

const EMPTY: Best = { combo: 0, survival: 0, xp: 0, reaction: 0 };

/** Lower-is-better min that treats 0 as "no value". */
const minMs = (a: number, b: number) => (a === 0 ? b : b === 0 ? a : Math.min(a, b));

const STORAGE_KEY = "reflex-arena-best";

function loadBest(difficulty: string): Best {
  try {
    const all = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return { ...EMPTY, ...all[difficulty] };
  } catch {
    return EMPTY;
  }
}

export default function RunEnd({
  state,
  onRetry,
  onMenu,
}: {
  state: GameState;
  onRetry: () => void;
  onMenu: () => void;
}) {
  const survival = Math.floor((state.endTime - state.startTime) / 1000);
  const accuracy =
    state.totalAttacks > 0
      ? Math.round((state.successfulAttacks / state.totalAttacks) * 100)
      : 0;
  const avgMs =
    state.reactionCount > 0
      ? Math.round(state.reactionSum / state.reactionCount)
      : 0;
  const bestMs = state.bestReactionMs;

  const profile = useProfile();
  // tällä runilla avatut saavutukset
  const earned = ACHIEVEMENTS.filter(
    (a) => (profile.achievements[a.id] ?? 0) >= state.startTime,
  );
  const levelsGained = state.level - state.startLevel;

  // Previous bests, read once when the screen opens.
  // ennätykset erikseen pelimuodoittain ja vaikeustasoittain
  const bestKey = `${state.mode}:${state.difficulty}`;
  const [prev] = useState(() => loadBest(bestKey));
  const victory = state.phase === "victory";
  const act = ACTS[state.act];
  const reached =
    state.mode !== "campaign"
      ? null
      : victory
        ? "Campaign complete!"
        : isBossWave(state.wave)
          ? `Fell to ${act.bossIcon} ${act.boss} (Act ${act.numeral})`
          : `Fell in Act ${act.numeral} · Wave ${state.wave + 1}`;

  const isNew = {
    combo: state.maxCombo > prev.combo,
    survival: survival > prev.survival,
    xp: state.runXp > prev.xp,
    reaction: bestMs > 0 && (prev.reaction === 0 || bestMs < prev.reaction),
  };

  useEffect(() => {
    try {
      const all = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
      all[bestKey] = {
        combo: Math.max(prev.combo, state.maxCombo),
        survival: Math.max(prev.survival, survival),
        xp: Math.max(prev.xp, state.runXp),
        reaction: minMs(prev.reaction, bestMs),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch {
      // storage unavailable – ignore
    }
  }, [prev, bestKey, state.maxCombo, state.runXp, survival, bestMs]);

  const tag = (n: boolean) =>
    n ? <span className="ml-2 text-yellow-400 text-xs font-bold">NEW BEST!</span> : null;

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-gradient-to-br from-purple-900 via-black to-indigo-900 text-white">
      <h1
        className={`font-black mb-2 drop-shadow-[0_0_15px_rgba(255,215,0,0.9)] ${
          victory ? "text-6xl text-yellow-300 animate-pop" : "text-5xl text-yellow-400"
        }`}
      >
        {victory ? "👑 VICTORY 👑" : "RUN COMPLETE"}
      </h1>
      {reached && <div className="mb-6 text-lg text-white/80">{reached}</div>}

      <div className="bg-black/60 backdrop-blur-md p-10 rounded-3xl shadow-[0_0_30px_rgba(168,85,247,0.8)] w-96 text-center space-y-3 border border-purple-500">
        <div className="text-sm uppercase tracking-widest text-purple-300">
          {state.mode} · {state.difficulty}
        </div>
        <div className="text-xl font-semibold">
          Combat Reflex {state.level}
          {levelsGained > 0 && (
            <span className="ml-2 text-sm text-lime-300 font-bold">
              ⬆ +{levelsGained} level{levelsGained > 1 ? "s" : ""}!
            </span>
          )}
        </div>
        <div className="text-purple-300">
          XP Gained: +{state.runXp}
          {tag(isNew.xp)}
        </div>
        <div>
          Max Combo: {state.maxCombo}
          {tag(isNew.combo)}
        </div>
        <div>Accuracy: {accuracy}%</div>
        <div>
          Reaction: {avgMs ? `${avgMs} ms avg` : "–"}
          {bestMs > 0 && (
            <span className="text-yellow-300"> · best {bestMs} ms</span>
          )}
          {tag(isNew.reaction)}
        </div>
        <div>
          Survival: {survival}s{tag(isNew.survival)}
        </div>

        {earned.length > 0 && (
          <div className="pt-2 space-y-1">
            {earned.map((a) => (
              <div
                key={a.id}
                className="rounded-lg bg-yellow-400/15 px-3 py-1 text-sm text-yellow-200"
              >
                {a.icon} {a.name}
              </div>
            ))}
          </div>
        )}

        <div className="pt-3 text-xs text-white/50">
          Best: {Math.max(prev.xp, state.runXp)} XP · combo{" "}
          {Math.max(prev.combo, state.maxCombo)} ·{" "}
          {Math.max(prev.survival, survival)}s
          {minMs(prev.reaction, bestMs) > 0 &&
            ` · ${minMs(prev.reaction, bestMs)} ms`}
        </div>
      </div>

      <div className="flex gap-6 mt-8">
        <button
          onClick={onRetry}
          className="px-8 py-3 bg-yellow-500 hover:bg-yellow-600 text-black font-bold rounded-xl shadow-lg transition-all duration-200"
        >
          Retry <span className="text-xs opacity-60">(Space)</span>
        </button>

        <button
          onClick={onMenu}
          className="px-8 py-3 bg-gray-700 hover:bg-gray-600 rounded-xl"
        >
          Menu
        </button>
      </div>
    </div>
  );
}
