/** Row of toggle buttons used for both stance and gear selection. */
export default function ChoiceButtons<T extends string>({
  label,
  options,
  active,
  onSelect,
}: {
  label: string;
  options: { value: T; key: string }[];
  active: T;
  onSelect: (v: T) => void;
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="text-xs uppercase tracking-widest text-white/60">
        {label}
      </div>
      <div className="flex gap-3">
        {options.map(({ value, key }) => (
          <button
            key={value}
            onClick={() => onSelect(value)}
            className={`w-28 py-2 rounded-xl border font-semibold transition ${
              active === value
                ? "bg-blue-600 text-white border-blue-400 shadow-[0_0_12px_rgba(59,130,246,0.9)] scale-105"
                : "bg-white/5 text-white/80 border-white/20 hover:bg-white/10"
            }`}
          >
            {value.toUpperCase()}
            <span className="ml-2 text-xs opacity-60">{key}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
