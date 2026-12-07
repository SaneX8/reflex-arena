/**
 * Hype lines shown under the reaction-time popup. Faster = louder.
 * `max` is the upper ms bound for the tier (mouse aim + key press, so ~250 ms is elite).
 */
export type HypeTier = {
  max: number;
  className: string;
  lines: string[];
};

/** Reactions under this count as GOD MODE (also used by achievements). */
export const GOD_MODE_MS = 220;

export const HYPE_TIERS: HypeTier[] = [
  {
    max: GOD_MODE_MS,
    className:
      "text-fuchsia-300 text-4xl drop-shadow-[0_0_14px_rgba(232,121,249,1)]",
    lines: [
      "GOD MODE",
      "ARE YOU EVEN HUMAN?",
      "TIME STOPPED",
      "SCRIPT DETECTED 👀",
      "FRAME PERFECT",
    ],
  },
  {
    max: 280,
    className: "text-yellow-300 text-3xl drop-shadow-[0_0_10px_rgba(253,224,71,0.9)]",
    lines: ["INHUMAN", "CRACKED", "LIGHTNING HANDS", "UNREAL", "BUILT DIFFERENT"],
  },
  {
    max: 350,
    className: "text-orange-300 text-3xl",
    lines: ["CLEAN", "SNIPED", "SHARP", "NASTY", "COLD BLOODED"],
  },
  {
    max: 450,
    className: "text-lime-300 text-2xl",
    lines: ["NICE", "SMOOTH", "ON POINT", "SOLID", "GOT IT"],
  },
  {
    max: 600,
    className: "text-white text-2xl",
    lines: ["OK", "NOT BAD", "DECENT", "FINE", "WARMING UP"],
  },
  {
    max: Infinity,
    className: "text-white/70 text-xl",
    lines: [
      "...WAKE UP?",
      "GRANDMA SPEED",
      "LAGGING?",
      "SNAIL MODE 🐌",
      "COFFEE BREAK?",
    ],
  },
];

export function hypeTier(ms: number): HypeTier {
  return HYPE_TIERS.find((t) => ms < t.max)!;
}

export function pickHype(ms: number): string {
  const { lines } = hypeTier(ms);
  return lines[Math.floor(Math.random() * lines.length)];
}
