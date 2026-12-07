"use client";

import { Difficulty } from "@/lib/types";
import { levelInfo, setTheme, useProfile } from "@/lib/profile";
import { THEMES, DIFFICULTY_UNLOCK } from "@/lib/themes";
import { ACHIEVEMENTS } from "@/lib/achievements";
import Instructions from "./Instructions";

const DIFFICULTIES: Difficulty[] = ["chill", "normal", "insane"];

export default function Menu({
  difficulty,
  onDifficulty,
  onStart,
}: {
  difficulty: Difficulty;
  onDifficulty: (d: Difficulty) => void;
  onStart: () => void;
}) {
  const profile = useProfile();
  const { level, xp, needed } = levelInfo(profile.totalXp);
  const unlockedCount = ACHIEVEMENTS.filter(
    (a) => profile.achievements[a.id],
  ).length;

  // lukittu vaikeustaso (esim. vanha valinta) → pelataan normalilla
  const playable = level >= DIFFICULTY_UNLOCK[difficulty];

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center gap-6 bg-gradient-to-br from-indigo-950 via-black to-purple-950 text-white p-6">
      <h1 className="text-5xl font-bold tracking-wide drop-shadow-[0_0_15px_rgba(168,85,247,0.8)]">
        Reflex Arena
      </h1>

      {/* ---------- profile ---------- */}
      <div className="w-full max-w-xl rounded-2xl border border-white/15 bg-white/5 p-5">
        <div className="flex items-baseline justify-between">
          <div className="text-2xl font-bold">Combat Reflex {level}</div>
          <div className="text-sm text-white/60">
            {profile.runs} runs · 🏆 {unlockedCount}/{ACHIEVEMENTS.length}
          </div>
        </div>
        <div className="mt-2 h-3 rounded bg-neutral-800 overflow-hidden">
          <div
            className="h-full bg-yellow-400"
            style={{ width: `${(xp / needed) * 100}%` }}
          />
        </div>
        <div className="mt-1 text-xs text-white/60">
          {xp} / {needed} XP to level {level + 1}
        </div>
      </div>

      {/* ---------- difficulty ---------- */}
      <div className="flex gap-3">
        {DIFFICULTIES.map((d) => {
          const need = DIFFICULTY_UNLOCK[d];
          const locked = level < need;
          return (
            <button
              key={d}
              disabled={locked}
              onClick={() => onDifficulty(d)}
              title={locked ? `Unlocks at Combat Reflex ${need}` : undefined}
              className={`px-5 py-2 rounded-xl border font-semibold transition ${
                locked
                  ? "bg-white/5 border-white/10 text-white/30 cursor-not-allowed"
                  : difficulty === d
                    ? "bg-purple-500 text-white border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.8)]"
                    : "bg-white/5 border-white/20 hover:bg-white/10"
              }`}
            >
              {locked ? `🔒 ${d.toUpperCase()} · Lv ${need}` : d.toUpperCase()}
            </button>
          );
        })}
      </div>

      <button
        onClick={() => {
          if (!playable) onDifficulty("normal");
          onStart();
        }}
        className="px-10 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-lg font-semibold shadow-lg"
      >
        Start Run <span className="text-sm opacity-70">(Space)</span>
      </button>

      {/* ---------- themes ---------- */}
      <div className="flex flex-col items-center gap-2">
        <div className="text-xs uppercase tracking-widest text-white/60">
          Arena theme
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {THEMES.map((t) => {
            const locked = level < t.unlockLevel;
            const active = profile.theme === t.id;
            return (
              <button
                key={t.id}
                disabled={locked}
                onClick={() => setTheme(t.id)}
                title={locked ? `Unlocks at Combat Reflex ${t.unlockLevel}` : t.name}
                className={`flex flex-col items-center gap-1 text-xs ${
                  locked ? "opacity-40 cursor-not-allowed" : ""
                }`}
              >
                <span
                  className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center ${
                    active ? "border-white scale-110" : "border-white/20"
                  }`}
                  style={{ background: t.swatch }}
                >
                  {locked && "🔒"}
                </span>
                {locked ? `Lv ${t.unlockLevel}` : t.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* ---------- achievements ---------- */}
      <details className="w-full max-w-xl rounded-2xl border border-white/15 bg-white/5 p-5">
        <summary className="cursor-pointer font-bold">
          🏆 Achievements ({unlockedCount}/{ACHIEVEMENTS.length})
        </summary>
        <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {ACHIEVEMENTS.map((a) => {
            const got = !!profile.achievements[a.id];
            return (
              <li
                key={a.id}
                className={`flex items-center gap-3 rounded-xl p-2 ${
                  got ? "bg-yellow-400/15" : "bg-black/30 opacity-50"
                }`}
              >
                <span className={`text-2xl ${got ? "" : "grayscale"}`}>
                  {got ? a.icon : "🔒"}
                </span>
                <span>
                  <span className="block font-semibold text-sm">{a.name}</span>
                  <span className="block text-xs text-white/70">{a.desc}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </details>

      {/* uusille pelaajille ohjeet auki */}
      <details
        open={profile.runs === 0}
        className="w-full max-w-xl [&>summary]:cursor-pointer"
      >
        <summary className="font-bold text-center mb-2">How to Play</summary>
        <Instructions />
      </details>
    </div>
  );
}
