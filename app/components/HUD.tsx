import { GameState } from "@/lib/types";
import { xpNeededFor, comboMultiplier } from "@/lib/gameReducer";
import { ACTS, PERK_BY_ID, WAVES_PER_ACT, isBossWave } from "@/lib/campaign";

/** Campaign position, or the boss HP bar during a boss wave. */
function CampaignBar({ state }: { state: GameState }) {
  const act = ACTS[state.act];

  if (isBossWave(state.wave)) {
    const pct = state.bossMaxHp ? (state.bossHp / state.bossMaxHp) * 100 : 0;
    return (
      <div className="w-full max-w-md text-center">
        <div className="text-sm font-bold tracking-wide text-red-200">
          {act.bossIcon} {act.boss.toUpperCase()} · {state.bossHp}/{state.bossMaxHp}
        </div>
        <div className="mt-1 h-4 rounded-full bg-black/60 border border-red-400/50 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-red-600 to-orange-500 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="font-bold">
        ACT {act.numeral} · {act.name}
      </span>
      {/* aaltojen etenemispallot */}
      <span className="flex gap-1">
        {Array.from({ length: WAVES_PER_ACT + 1 }).map((_, i) => (
          <span
            key={i}
            className={`w-2.5 h-2.5 rounded-full ${
              i < state.wave
                ? "bg-yellow-300"
                : i === state.wave
                  ? "bg-white animate-pulse"
                  : "bg-white/20"
            } ${i === WAVES_PER_ACT ? "ring-1 ring-red-400" : ""}`}
          />
        ))}
      </span>
      <span className="text-white/70">
        {state.waveAttacks}/{act.waveSize}
      </span>
    </div>
  );
}

export default function HUD({ state }: { state: GameState }) {
  const xpNeeded = xpNeededFor(state.level);
  const xpPercent = (state.xp / xpNeeded) * 100;
  const mult = comboMultiplier(state.combo);

  return (
    <div className="flex flex-col items-center gap-2 w-full">
      {state.mode === "campaign" && <CampaignBar state={state} />}

      <div className="flex gap-6 font-semibold text-lg">
        <div>
          {"❤".repeat(Math.max(0, state.hp))}
          <span className="opacity-30">
            {"❤".repeat(Math.max(0, state.maxHp - state.hp))}
          </span>
          {state.shields > 0 && (
            <span className="ml-2 text-sm">🛡️×{state.shields}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          Combo: {state.combo}
          {mult > 1 && (
            <span
              key={mult}
              className={`animate-pop px-2 rounded-lg text-black font-black ${
                mult >= 4
                  ? "bg-orange-400"
                  : mult === 3
                    ? "bg-yellow-300"
                    : "bg-lime-300"
              }`}
            >
              ×{mult}
            </span>
          )}
          {state.onFire && <span className="animate-pulse">🔥</span>}
        </div>
      </div>

      <div className="flex items-center gap-3 text-sm">
        <span className="font-bold">Combat Reflex {state.level}</span>
        <div className="w-40 h-2 bg-neutral-800 rounded overflow-hidden">
          <div
            className="h-full bg-yellow-400 transition-all duration-200"
            style={{ width: `${xpPercent}%` }}
          />
        </div>
      </div>

      {state.perks.length > 0 && (
        <div className="flex gap-1 text-lg" title="Your perks">
          {state.perks.map((id, i) => (
            <span key={i} title={PERK_BY_ID[id].name}>
              {PERK_BY_ID[id].icon}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
