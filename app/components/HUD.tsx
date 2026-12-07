import { GameState } from "@/lib/types";
import { xpNeededFor, comboMultiplier, MAX_HP } from "@/lib/gameReducer";

export default function HUD({ state }: { state: GameState }) {
  const xpNeeded = xpNeededFor(state.level);
  const xpPercent = (state.xp / xpNeeded) * 100;
  const mult = comboMultiplier(state.combo);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex gap-6 font-semibold text-lg">
        <div>
          {"❤".repeat(Math.max(0, state.hp))}
          <span className="opacity-30">{"❤".repeat(Math.max(0, MAX_HP - state.hp))}</span>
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

      <div className="mt-2 text-center">
        <div className="text-lg font-bold">Combat Reflex {state.level}</div>

        <div className="w-52 h-3 bg-neutral-800 rounded overflow-hidden mt-1">
          <div
            className="h-full bg-yellow-400 transition-all duration-200"
            style={{ width: `${xpPercent}%` }}
          />
        </div>

        <div className="text-xs text-gray-300 mt-1">
          {state.xp} / {xpNeeded} XP
        </div>
      </div>
    </div>
  );
}
