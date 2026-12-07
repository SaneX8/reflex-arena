import { Attack, Stance } from "@/lib/types";
import { hypeTier } from "@/lib/hype";

export const STYLE_COLORS: Record<Stance, string> = {
  arc: "from-sky-500 to-indigo-600 shadow-[0_0_30px_rgba(56,189,248,0.8)]",
  blade: "from-rose-500 to-red-700 shadow-[0_0_30px_rgba(244,63,94,0.8)]",
  bolt: "from-lime-500 to-emerald-700 shadow-[0_0_30px_rgba(132,204,22,0.8)]",
};

export const STYLE_ICONS: Record<Stance, string> = {
  arc: "🔮",
  blade: "⚔️",
  bolt: "🏹",
};

export type HitPopup = {
  id: number;
  ms: number;
  hype: string;
  x: number;
  y: number;
};

/** The play area where the stance icons pop up and get clicked. */
export default function TargetArena({
  attack,
  clicked,
  onClick,
  popup,
}: {
  attack: Attack | null;
  clicked: Stance | null;
  onClick: (s: Stance) => void;
  popup: HitPopup | null;
}) {
  return (
    <div className="relative w-full max-w-2xl h-[340px] rounded-3xl border border-white/15 bg-black/25 cursor-crosshair select-none overflow-hidden">
      {!attack && !popup && (
        <div className="absolute inset-0 flex items-center justify-center text-white/25 text-sm uppercase tracking-widest">
          get ready
        </div>
      )}

      {popup && (
        <div
          key={popup.id}
          className={`absolute pointer-events-none font-black text-center whitespace-nowrap leading-tight animate-floatUp ${
            hypeTier(popup.ms).className
          }`}
          // pidetään popup areenan sisällä reunoillakin
          style={{
            left: `${Math.min(80, Math.max(20, popup.x))}%`,
            top: `${Math.max(25, popup.y)}%`,
          }}
        >
          <div className="italic tracking-wide">{popup.hype}</div>
          <div className="text-base opacity-90">{popup.ms} ms</div>
        </div>
      )}

      {attack?.targets.map((t) => (
        <button
          key={`${attack.uid}-${t.stance}`}
          // pointerdown reagoi nopeammin kuin click
          onPointerDown={(e) => {
            e.preventDefault();
            onClick(t.stance);
          }}
          className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br flex flex-col items-center justify-center font-bold animate-fadeIn transition-transform hover:scale-110 ${
            STYLE_COLORS[t.stance]
          } ${clicked === t.stance ? "ring-4 ring-white scale-110" : ""}`}
          style={{
            left: `${t.x}%`,
            top: `${t.y}%`,
            width: attack.targetSize,
            height: attack.targetSize,
            fontSize: attack.targetSize * 0.38,
          }}
        >
          <span>{STYLE_ICONS[t.stance]}</span>
          <span
            className="leading-none tracking-wide"
            style={{ fontSize: Math.max(9, attack.targetSize * 0.13) }}
          >
            {t.stance.toUpperCase()}
          </span>
        </button>
      ))}
    </div>
  );
}
