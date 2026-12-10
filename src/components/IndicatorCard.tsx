import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { IndicatorDef, IndicatorValue } from '@/lib/types';
import { href, type Locale } from '@/config/site';
import { fmt } from '@/lib/format';
import { changeText, changeTone } from '@/lib/indicator';
import { asStatus, STATUS_STYLES, statusLabel } from '@/lib/status';
import Sparkline from './Sparkline';

const toneClass = {
  pos: 'text-emerald-400',
  neg: 'text-rose-400',
  flat: 'text-zinc-500',
};

export default function IndicatorCard({
  def,
  value,
  locale,
  spark,
}: {
  def: IndicatorDef;
  value?: IndicatorValue;
  locale: Locale;
  spark?: number[];
}) {
  const label = locale === 'zh' ? def.zh.label : def.en.label;
  const subtext = locale === 'zh' ? def.zh.subtext : def.en.subtext;
  const display = fmt(value?.value, def.format);
  const change = changeText(def, value?.change, value?.changePct);
  const tone = changeTone(value?.change);
  const s = asStatus(value?.status);
  const st = STATUS_STYLES[s];
  const unavailable = value?.value === null || value?.value === undefined;

  return (
    <Link
      href={href(locale, `/indicator/${def.id}`)}
      className="panel panel-hover group relative flex min-h-[148px] flex-col overflow-hidden p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[13px] font-medium text-zinc-200 group-hover:text-white">{label}</div>
          <div className="mt-0.5 truncate text-[11px] text-zinc-500">{subtext}</div>
        </div>
        <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${unavailable ? 'bg-zinc-600' : st.dot}`} />
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span className="tabular font-mono text-[25px] font-medium leading-none tracking-tight text-zinc-50">{display}</span>
        <span className={`tabular shrink-0 font-mono text-[12px] ${unavailable ? 'text-zinc-600' : toneClass[tone]}`}>
          {unavailable ? '' : change}
        </span>
      </div>

      <div className="mt-auto pt-3">
        {spark && spark.length > 1 ? (
          <div className="opacity-70 transition-opacity group-hover:opacity-100">
            <Sparkline values={spark} height={26} />
          </div>
        ) : (
          <div className="h-[26px]" />
        )}
        <div className="mt-2 flex items-center justify-between text-[10px]">
          <span className={unavailable ? 'text-zinc-600' : st.text}>
            {unavailable ? (locale === 'zh' ? '数据源暂不可用' : 'Feed unavailable') : statusLabel(s, locale)}
            {value?.stale ? ` · ${locale === 'zh' ? '陈旧' : 'stale'}` : ''}
          </span>
          <span className="flex items-center gap-0.5 text-zinc-600 opacity-0 transition-opacity group-hover:opacity-100">
            {locale === 'zh' ? '详情' : 'Read'}
            <ArrowUpRight className="h-3 w-3" />
          </span>
        </div>
      </div>
    </Link>
  );
}
