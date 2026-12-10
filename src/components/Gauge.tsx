/** Semi-circular 0-100 gauge used for risk and sentiment scores. */
export default function Gauge({
  value,
  size = 132,
  label,
  sublabel,
  color,
}: {
  value: number;
  size?: number;
  label?: string;
  sublabel?: string;
  color?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  const stroke = color ?? (v < 35 ? '#34d399' : v < 60 ? '#fbbf24' : '#fb7185');
  const r = 50;
  const circumference = Math.PI * r;
  const dash = (v / 100) * circumference;
  return (
    <div className="flex flex-col items-center" style={{ width: size }}>
      <svg viewBox="0 0 120 70" width={size} height={size * 0.62} className="overflow-visible">
        <path d="M10 60 A50 50 0 0 1 110 60" fill="none" stroke="#27272a" strokeWidth="7" strokeLinecap="round" />
        <path
          d="M10 60 A50 50 0 0 1 110 60"
          fill="none"
          stroke={stroke}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          style={{ filter: `drop-shadow(0 0 6px ${stroke}55)` }}
        />
        <text x="60" y="52" textAnchor="middle" className="fill-zinc-50" style={{ font: '600 20px ui-monospace, monospace' }}>
          {Math.round(v)}
        </text>
        <text x="60" y="66" textAnchor="middle" className="fill-zinc-500" style={{ font: '500 7.5px ui-sans-serif, system-ui' }}>
          {label ?? '/ 100'}
        </text>
        {sublabel && (
          <text x="60" y="60" textAnchor="middle" className="fill-zinc-500" style={{ font: '500 4px ui-sans-serif' }}>
            {sublabel}
          </text>
        )}
      </svg>
    </div>
  );
}
