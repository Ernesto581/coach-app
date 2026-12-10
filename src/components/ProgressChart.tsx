import type { ProgressEntry } from "@/domain/types";

const W = 600;
const H = 220;
const PAD = { top: 16, right: 16, bottom: 28, left: 40 };

function formatShortDate(iso: string) {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

/** Dependency-free SVG line chart for weight over time. */
export function ProgressChart({ entries }: { entries: ProgressEntry[] }) {
  if (entries.length < 2) {
    return <p className="text-sm text-muted">Todavía no hay suficientes registros para mostrar el progreso.</p>;
  }
  const values = entries.map((e) => e.weightKg);
  const min = Math.floor(Math.min(...values) - 1);
  const max = Math.ceil(Math.max(...values) + 1);
  const x = (i: number) => PAD.left + (i / (entries.length - 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + ((max - v) / (max - min)) * (H - PAD.top - PAD.bottom);
  const line = entries.map((e, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(e.weightKg).toFixed(1)}`).join(" ");
  const area = `${line} L${x(entries.length - 1)},${H - PAD.bottom} L${x(0)},${H - PAD.bottom} Z`;
  const ticks = [min, (min + max) / 2, max];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Evolución del peso">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeDasharray="4 4" />
          <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">
            {t.toFixed(0)}
          </text>
        </g>
      ))}
      <path d={area} fill="var(--accent)" opacity="0.08" />
      <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" />
      {entries.map((e, i) => (
        <circle key={e.date} cx={x(i)} cy={y(e.weightKg)} r="3.5" fill="var(--background)" stroke="var(--accent)" strokeWidth="2">
          <title>{`${formatShortDate(e.date)}: ${e.weightKg} kg`}</title>
        </circle>
      ))}
      {[0, entries.length - 1].map((i) => (
        <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : "end"} fontSize="11" fill="var(--muted)">
          {formatShortDate(entries[i].date)}
        </text>
      ))}
    </svg>
  );
}
