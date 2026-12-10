import { asStatus, STATUS_STYLES, statusLabel } from '@/lib/status';
import type { Locale } from '@/config/site';

export default function StatusBadge({
  status,
  locale,
  label,
  compact = false,
}: {
  status: string | null | undefined;
  locale: Locale;
  label?: string;
  compact?: boolean;
}) {
  const s = asStatus(status);
  const st = STATUS_STYLES[s];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium ${st.text} ${st.border} ${st.bg}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
      {label ?? (compact ? '' : statusLabel(s, locale))}
    </span>
  );
}
