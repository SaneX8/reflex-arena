export type Phase = "menu" | "telegraph" | "input" | "run_end";

export type Stance = "arc" | "blade" | "bolt";
export type GearSet = "staff" | "sword" | "bow";

export type Difficulty = "chill" | "normal" | "insane";

export type ResultKind = "perfect" | "good" | "hit" | "slow" | "fooled" | "wrong";

/** A clickable stance icon, positioned in % of the arena. */
export type Target = { stance: Stance; x: number; y: number };

export type Attack = {
  uid: number;
  style: Stance;
  requiredGear: GearSet;
  reactionMs: number;
  /** If set, this style is shown first and swapped to the real one at revealMs. */
  feintStyle?: Stance;
  revealMs: number;
  boss: boolean;
  targets: Target[];
  /** Icon diameter in px – shrinks as the run gets harder. */
  targetSize: number;
};

export type GameState = {
  phase: Phase;

  difficulty: Difficulty;

  hp: number;

  combo: number;
  maxCombo: number;

  xp: number;
  runXp: number;
  level: number;

  totalAttacks: number;
  successfulAttacks: number;

  startTime: number;
  endTime: number;

  currentAttack: Attack | null;
  revealed: boolean;

  /** Stance icon clicked for the current attack (resets every attack). */
  clickedStance: Stance | null;
  activeGear: GearSet;

  attackStart: number;

  bossActive: boolean;
  bossUntil: number;
  nextBossAt: number;

  /** Reaction time of the latest successful hit, in ms. */
  lastReactionMs: number;
  /** Fun line matching the reaction time ("GOD MODE" etc.). */
  hype: string;
  reactionSum: number;
  reactionCount: number;
  bestReactionMs: number;

  /** Perfects in a row – 5 lights the ON FIRE mode. */
  perfectStreak: number;
  onFire: boolean;

  /** Lifetime level when this run started (for the "level up" banner). */
  startLevel: number;

  // achievement counters for this run
  godModeCount: number;
  feintsBeaten: number;
  bossHits: number;
  /** When ON FIRE was lit (0 = not burning). */
  fireStart: number;
  bestFireMs: number;
  /** When the first heart was lost (0 = untouched so far). */
  firstDamageAt: number;

  lastResult: ResultKind | null;
  resultId: number;

  message: string;
};
