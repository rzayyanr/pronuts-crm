interface SparklineProps {
  data: number[];
  tone?: "warm" | "brand" | "danger";
  width?: number;
  height?: number;
}

const STROKE: Record<NonNullable<SparklineProps["tone"]>, string> = {
  warm: "var(--golden)",
  brand: "var(--olive)",
  danger: "var(--danger)",
};

export function Sparkline({
  data,
  tone = "warm",
  width = 76,
  height = 28,
}: SparklineProps) {
  const safe = data.length >= 2 ? data : [0, data[0] ?? 0];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = max - min || 1;
  const pad = 3;

  const points = safe
    .map((v, i) => {
      const x = pad + (i / (safe.length - 1)) * (width - pad * 2);
      const y = height - pad - ((v - min) / span) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      className="kpi-spark"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden="true"
    >
      <polyline
        points={points}
        stroke={STROKE[tone]}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
