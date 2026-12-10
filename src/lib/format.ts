const nfCache = new Map<string, (value: number) => string>();
function nf(digits: number, grouping = true) {
  const key = `${digits}:${grouping}`;
  let f = nfCache.get(key);
  if (!f) {
    const formatter = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      useGrouping: grouping,
    });
    f = (value: number) => formatter.format(value);
    nfCache.set(key, f);
  }
  return f;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Format a numeric value using an indicator's `format` token. Values are always in display units. */
export function fmt(value: number | null | undefined, format = 'number2'): string {
  if (!isNum(value)) return '—';
  switch (format) {
    case 'percent':
      return `${nf(2)(value)}%`;
    case 'percent1':
      return `${nf(1)(value)}%`;
    case 'percent2':
      return `${nf(2)(value)}%`;
    case 'percentSigned':
      return `${value > 0 ? '+' : ''}${nf(2)(value)}%`;
    case 'yoyPercent':
      return `${value > 0 ? '+' : ''}${nf(1)(value)}%`;
    case 'number1':
      return nf(1)(value);
    case 'number2':
      return nf(2)(value);
    case 'number1Signed':
      return `${value > 0 ? '+' : ''}${nf(1)(value)}`;
    case 'number2Signed':
      return `${value > 0 ? '+' : ''}${nf(2)(value)}`;
    case 'trillionUsd':
      return `$${nf(2)(value)}T`;
    case 'usd0':
      return `$${nf(0)(value)}`;
    case 'usd1':
      return `$${nf(1)(value)}`;
    case 'usd2':
      return `$${nf(2)(value)}`;
    case 'thousands':
      return nf(0)(value);
    case 'ratio2':
      return nf(2)(value);
    case 'ratio3':
      return nf(3)(value);
    case 'multiple1':
      return `${nf(1)(value)}x`;
    case 'score100':
    case 'index0':
      return nf(0)(value);
    default:
      return nf(2)(value);
  }
}

export function fmtPct(value: number | null | undefined, digits = 2, signed = true): string {
  if (!isNum(value)) return '—';
  return `${signed && value > 0 ? '+' : ''}${nf(digits)(value)}%`;
}

export function fmtNum(value: number | null | undefined, digits = 2): string {
  if (!isNum(value)) return '—';
  return nf(digits)(value);
}

export function fmtCap(value: number | null | undefined): string {
  if (!isNum(value) || value <= 0) return '—';
  if (value >= 1e12) return `$${nf(2)(value / 1e12)}T`;
  if (value >= 1e9) return `$${nf(1)(value / 1e9)}B`;
  if (value >= 1e6) return `$${nf(0)(value / 1e6)}M`;
  return `$${nf(0)(value)}`;
}

export function fmtVolume(value: number | null | undefined): string {
  if (!isNum(value)) return '—';
  if (value >= 1e9) return `${nf(2)(value / 1e9)}B`;
  if (value >= 1e6) return `${nf(1)(value / 1e6)}M`;
  if (value >= 1e3) return `${nf(1)(value / 1e3)}K`;
  return nf(0)(value);
}

export function fmtCompact(value: number | null | undefined): string {
  if (!isNum(value)) return '—';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e12) return `${sign}${nf(2)(abs / 1e12)}T`;
  if (abs >= 1e9) return `${sign}${nf(1)(abs / 1e9)}B`;
  if (abs >= 1e6) return `${sign}${nf(1)(abs / 1e6)}M`;
  if (abs >= 1e3) return `${sign}${nf(1)(abs / 1e3)}K`;
  return `${sign}${nf(0)(abs)}`;
}

export function fmtDate(iso: string | null | undefined, locale = 'en'): string {
  if (!iso) return '—';
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: locale === 'zh' ? '2-digit' : 'short',
    day: '2-digit',
    timeZone: 'UTC',
  });
}

export function fmtDateShort(iso: string | null | undefined, locale = 'en'): string {
  if (!iso) return '—';
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale === 'zh' ? 'zh-CN' : 'en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function fmtDateTime(iso: string | null | undefined, locale = 'en'): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(locale === 'zh' ? 'zh-CN' : 'en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    hour12: false,
  });
}

export function fmtBp(value: number | null | undefined): string {
  if (!isNum(value)) return '—';
  return `${value > 0 ? '+' : ''}${nf(0)(value)}bp`;
}

export const toneOf = (value: number | null | undefined): 'pos' | 'neg' | 'flat' => {
  if (!isNum(value) || value === 0) return 'flat';
  return value > 0 ? 'pos' : 'neg';
};
