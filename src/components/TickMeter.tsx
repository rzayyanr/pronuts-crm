interface TickMeterProps {
  /** Jumlah batang terisi dari 0 sampai 10. */
  filled: number;
  tone: "ok" | "warn" | "danger";
  label: string;
}

const TICKS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function TickMeter({ filled, tone, label }: TickMeterProps) {
  const count = Math.max(0, Math.min(10, Math.round(filled)));

  return (
    <span className="tick-meter">
      <span className="tick-bars" aria-hidden="true">
        {TICKS.map((i) => (
          <span
            key={i}
            className={`tick-bar${i < count ? ` filled ${tone}` : ""}`}
          />
        ))}
      </span>
      <span className={`tick-label${tone === "danger" ? " danger" : ""}`}>
        {label}
      </span>
    </span>
  );
}
