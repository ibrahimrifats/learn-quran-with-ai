interface ProgressRingProps {
  value: number;
  max: number;
  size?: number;
  /** Read aloud instead of the numbers drawn inside ("25 of 40 pages read today"). */
  label: string;
  children?: React.ReactNode;
}

/** Today's ring. Colour is never the only signal: the numbers sit inside and the label is spoken. */
export function ProgressRing({ value, max, size = 168, label, children }: ProgressRingProps) {
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const fraction = max > 0 ? Math.min(1, value / max) : 1;

  return (
    <div role="img" aria-label={label} className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - fraction)}
          className="transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none"
        />
      </svg>
      <div aria-hidden="true" className="absolute inset-0 grid place-items-center text-center">
        {children}
      </div>
    </div>
  );
}
