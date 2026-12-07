"use client";

import { useEffect, useSyncExternalStore } from "react";
import { music } from "@/lib/music";

export default function MuteButton() {
  const muted = useSyncExternalStore(
    music().subscribe,
    () => music().muted,
    () => false,
  );

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (!e.repeat && e.key.toLowerCase() === "m") music().toggleMute();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  return (
    <button
      onClick={(e) => {
        music().toggleMute();
        e.currentTarget.blur(); // ettei Space paina nappia uudestaan
      }}
      title={muted ? "Unmute music (M)" : "Mute music (M)"}
      className="fixed top-4 right-4 z-50 w-11 h-11 rounded-full bg-black/40 border border-white/20 text-white text-xl hover:bg-black/60 transition"
    >
      {muted ? "🔇" : "🎵"}
    </button>
  );
}
