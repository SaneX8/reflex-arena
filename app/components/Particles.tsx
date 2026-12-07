"use client";

export default function Particles({ trigger }: { trigger: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 flex justify-center items-center">
      {[...Array(12)].map((_, i) => (
        <span
          key={`${trigger}-${i}`}
          className="absolute w-2 h-2 bg-yellow-400 rounded-full animate-ping"
          style={{
            animationDelay: `${i * 40}ms`,
          }}
        />
      ))}
    </div>
  );
}
