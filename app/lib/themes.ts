import { Difficulty } from "./types";
import { ThemeId } from "./profile";

export type Theme = {
  id: ThemeId;
  name: string;
  unlockLevel: number;
  /** Small preview colour for the theme picker. */
  swatch: string;
  /** Arena background; `step` changes every attack so the scene feels alive. */
  background: (step: number) => string;
};

export const THEMES: Theme[] = [
  {
    id: "classic",
    name: "Classic",
    unlockLevel: 1,
    swatch: "linear-gradient(135deg, hsl(200,60%,35%), hsl(260,60%,20%))",
    background: (step) => {
      const hue = (step * 23) % 360;
      return `linear-gradient(135deg, hsl(${hue},60%,25%), hsl(${hue + 60},60%,12%))`;
    },
  },
  {
    id: "inferno",
    name: "Inferno",
    unlockLevel: 5,
    swatch: "linear-gradient(135deg, #ea580c, #450a0a)",
    background: (step) => {
      const l = 22 + (step % 4) * 2;
      return `radial-gradient(ellipse at bottom, hsl(20,90%,${l}%), #2a0606 60%, #0c0202)`;
    },
  },
  {
    id: "frost",
    name: "Frost",
    unlockLevel: 10,
    swatch: "linear-gradient(135deg, #67e8f9, #1e3a8a)",
    background: (step) => {
      const hue = 190 + (step % 6) * 5;
      return `linear-gradient(160deg, hsl(${hue},70%,32%), hsl(220,70%,14%) 70%)`;
    },
  },
  {
    id: "void",
    name: "Void",
    unlockLevel: 15,
    swatch: "radial-gradient(circle, #7c3aed, #000)",
    background: (step) => {
      const hue = 270 + (step % 5) * 8;
      return `radial-gradient(circle at center, hsl(${hue},70%,18%), #000 70%)`;
    },
  },
  {
    id: "gold",
    name: "Golden",
    unlockLevel: 25,
    swatch: "linear-gradient(135deg, #fde047, #a16207)",
    background: (step) => {
      const l = 24 + (step % 3) * 3;
      return `linear-gradient(135deg, hsl(45,85%,${l}%), hsl(30,70%,10%))`;
    },
  },
];

export const THEME_BY_ID = Object.fromEntries(THEMES.map((t) => [t.id, t])) as Record<
  ThemeId,
  Theme
>;

/** Difficulty locks: level needed to play each one. */
export const DIFFICULTY_UNLOCK: Record<Difficulty, number> = {
  chill: 1,
  normal: 1,
  insane: 10,
};
