"use client";

import { useEffect, useState } from "react";

// Remount with a new `key` for every attack so the bar starts from 100%.
export default function ReactionBar({
  durationMs,
  bossActive = false,
}: {
  durationMs: number;
  bossActive?: boolean;
}) {
  const [pct, setPct] = useState(100);

  useEffect(() => {
    const start = performance.now();
    let id = 0;

    const tick = (t: number) => {
      const progress = Math.max(0, 100 - ((t - start) / durationMs) * 100);
      setPct(progress);
      if (progress > 0) id = requestAnimationFrame(tick);
    };

    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [durationMs]);

  const barColor =
    pct < 25 ? "bg-red-500" : bossActive ? "bg-purple-500" : "bg-green-500";

  return (
    <div className="w-full h-4 bg-neutral-900/80 rounded-full overflow-hidden">
      <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
