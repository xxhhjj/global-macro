export default function Sparkline({
  values,
  width = 120,
  height = 32,
  color,
  className = '',
  strokeWidth = 1.4,
}: {
  values: (number | null | undefined)[];
  width?: number;
  height?: number;
  color?: string;
  className?: string;
  strokeWidth?: number;
}) {
  const clean = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (clean.length < 2) return null;
  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const span = max - min || 1;
  const step = width / (clean.length - 1);
  const pts = clean.map((v, i) => `${(i * step).toFixed(2)},${(height - 2 - ((v - min) / span) * (height - 4)).toFixed(2)}`);
  const stroke = color ?? (clean[clean.length - 1] >= clean[0] ? '#34d399' : '#fb7185');
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} preserveAspectRatio="none" className={className} aria-hidden>
      <polyline
        points={pts.join(' ')}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        opacity={0.9}
      />
    </svg>
  );
}
