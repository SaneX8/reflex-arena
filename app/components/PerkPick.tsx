"use client";

import { GameState, PerkId } from "@/lib/types";
import { ACTS, PERK_BY_ID, WAVES_PER_ACT, isBossWave } from "@/lib/campaign";

/** Between-wave screen: pick one of three perks (click or 1 / 2 / 3). */
export default function PerkPick({
  state,
  onPick,
}: {
  state: GameState;
  onPick: (p: PerkId) => void;
}) {
  const actCleared = isBossWave(state.wave);
  const nextAct = actCleared ? ACTS[state.act + 1] : null;
  const nextLabel = actCleared
    ? `Next: Act ${nextAct?.numeral} · ${nextAct?.name}`
    : state.wave + 1 === WAVES_PER_ACT
      ? `Next: ${ACTS[state.act].bossIcon} ${ACTS[state.act].boss}`
      : `Next: Wave ${state.wave + 2}`;

  return (
    <div className="flex flex-col items-center gap-6 animate-fadeIn">
      <div className="text-center">
        <div className="text-4xl font-black tracking-wide text-yellow-300 drop-shadow-[0_0_12px_rgba(253,224,71,0.8)]">
          {actCleared ? `ACT ${ACTS[state.act].numeral} CLEARED!` : "WAVE CLEARED"}
        </div>
        <div className="mt-1 text-white/80">{state.message}</div>
        <div className="mt-1 text-sm text-white/60">{nextLabel}</div>
      </div>

      <div className="text-sm uppercase tracking-widest text-white/60">
        Choose a perk
      </div>

      <div className="flex flex-wrap justify-center gap-4">
        {state.perkChoices.map((id, i) => {
          const p = PERK_BY_ID[id];
          const stacks = state.perks.filter((x) => x === id).length;
          return (
            <button
              key={id}
              onClick={() => onPick(id)}
              className="w-48 rounded-2xl border border-white/20 bg-black/50 p-4 text-left transition hover:-translate-y-1 hover:border-yellow-300 hover:shadow-[0_0_20px_rgba(253,224,71,0.5)]"
            >
              <div className="flex items-center justify-between">
                <span className="text-4xl">{p.icon}</span>
                <span className="rounded bg-white/10 px-2 text-xs text-white/70">
                  {i + 1}
                </span>
              </div>
              <div className="mt-2 font-bold">
                {p.name}
                {stacks > 0 && (
                  <span className="ml-1 text-xs text-lime-300">
                    (have {stacks})
                  </span>
                )}
              </div>
              <div className="text-sm text-white/70">{p.desc}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
