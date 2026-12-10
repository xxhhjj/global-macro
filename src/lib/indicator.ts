import type { IndicatorDef } from './types';
import { fmt, fmtBp, fmtPct } from './format';

/** Human-readable 1-day change for an indicator, respecting unit conventions. */
export function changeText(def: IndicatorDef, change: number | null | undefined, changePct: number | null | undefined): string {
  if (change === null || change === undefined || !Number.isFinite(change)) return '—';
  if (def.changeMode === 'pct' && changePct !== null && changePct !== undefined) return fmtPct(changePct);
  if (def.format.startsWith('percent')) return fmtBp(change * 100);
  const abs = fmt(Math.abs(change), def.format);
  return `${change >= 0 ? '+' : '−'}${abs}`;
}

export const changeTone = (change: number | null | undefined): 'pos' | 'neg' | 'flat' =>
  change === null || change === undefined || !Number.isFinite(change) || change === 0
    ? 'flat'
    : change > 0
      ? 'pos'
      : 'neg';
