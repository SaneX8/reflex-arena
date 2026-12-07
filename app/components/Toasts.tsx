"use client";

import { useToasts } from "@/lib/toasts";

/** Achievement / level-up notifications stacked at the top of the screen. */
export default function Toasts() {
  const toasts = useToasts();

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-fadeIn flex items-center gap-3 rounded-2xl border border-yellow-400/60 bg-black/80 px-5 py-3 text-white shadow-[0_0_25px_rgba(250,204,21,0.5)] backdrop-blur"
        >
          <span className="text-3xl">{t.icon}</span>
          <span>
            <span className="block text-xs uppercase tracking-widest text-yellow-300">
              {t.title}
            </span>
            <span className="block font-bold">{t.text}</span>
          </span>
        </div>
      ))}
    </div>
  );
}
