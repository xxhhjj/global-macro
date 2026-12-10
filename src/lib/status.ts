export type Status = 'success' | 'neutral' | 'warning' | 'danger';

export const STATUS_STYLES: Record<
  Status,
  { text: string; dot: string; border: string; bg: string; glow: string }
> = {
  success: {
    text: 'text-emerald-300',
    dot: 'bg-emerald-400',
    border: 'border-emerald-500/30',
    bg: 'bg-emerald-500/10',
    glow: 'shadow-[0_0_24px_-8px_rgba(16,185,129,0.6)]',
  },
  neutral: {
    text: 'text-zinc-300',
    dot: 'bg-zinc-400',
    border: 'border-zinc-600/40',
    bg: 'bg-zinc-500/10',
    glow: '',
  },
  warning: {
    text: 'text-amber-300',
    dot: 'bg-amber-400',
    border: 'border-amber-500/30',
    bg: 'bg-amber-500/10',
    glow: 'shadow-[0_0_24px_-8px_rgba(251,191,36,0.5)]',
  },
  danger: {
    text: 'text-rose-300',
    dot: 'bg-rose-400',
    border: 'border-rose-500/30',
    bg: 'bg-rose-500/10',
    glow: 'shadow-[0_0_24px_-8px_rgba(251,113,133,0.5)]',
  },
};

export const asStatus = (s: string | null | undefined): Status =>
  s === 'success' || s === 'warning' || s === 'danger' ? s : 'neutral';

export const statusLabel = (s: Status, locale: 'en' | 'zh') =>
  ({
    success: locale === 'zh' ? '健康' : 'Healthy',
    neutral: locale === 'zh' ? '中性' : 'Neutral',
    warning: locale === 'zh' ? '警戒' : 'Caution',
    danger: locale === 'zh' ? '风险' : 'Risk',
  })[s];

export const trendLabel = (t: string | null | undefined, locale: 'en' | 'zh') =>
  ({
    uptrend: locale === 'zh' ? '上升趋势' : 'Uptrend',
    pullback: locale === 'zh' ? '回调' : 'Pullback',
    downtrend: locale === 'zh' ? '下降趋势' : 'Downtrend',
  })[t ?? ''] ?? (locale === 'zh' ? '中性' : 'Neutral');

export const REGIME_TONE: Record<string, string> = {
  'risk-on': 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
  neutral: 'text-sky-300 border-sky-500/30 bg-sky-500/10',
  'risk-off': 'text-rose-300 border-rose-500/30 bg-rose-500/10',
};
