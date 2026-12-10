import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import type { CalendarEvent } from '@/lib/types';
import { href, type Locale } from '@/config/site';
import { getDict } from '@/i18n/dictionary';

const IMP: Record<string, string> = {
  high: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  medium: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  low: 'border-zinc-700/60 bg-zinc-800/40 text-zinc-400',
};

const TYPE: Record<string, string> = {
  macro: 'border-sky-500/25 bg-sky-500/10 text-sky-300',
  earnings: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300',
};

export default function EventList({
  events,
  locale,
  limit,
  dense = false,
}: {
  events: CalendarEvent[];
  locale: Locale;
  limit?: number;
  dense?: boolean;
}) {
  const dict = getDict(locale);
  const list = limit ? events.slice(0, limit) : events;
  if (!list.length) {
    return <p className="py-8 text-center text-[12px] text-zinc-500">{dict.calendar.noEvents}</p>;
  }
  return (
    <div className="divide-y divide-zinc-800/70">
      {list.map((e) => {
        const d = new Date(`${e.date}T00:00:00Z`);
        const month = d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase();
        const day = d.toLocaleDateString('en-US', { day: '2-digit', timeZone: 'UTC' });
        const title = locale === 'zh' ? e.titleZh : e.title;
        const detail = locale === 'zh' ? e.detailZh : e.detail;
        const inner = (
          <>
            <div className="flex w-11 shrink-0 flex-col items-center rounded-lg border border-zinc-800/80 bg-zinc-900/60 py-1 leading-none">
              <span className="text-[9px] font-semibold tracking-wider text-zinc-500">{month}</span>
              <span className="tabular mt-0.5 font-mono text-[15px] font-medium text-zinc-200">{day}</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate text-[13px] font-medium text-zinc-200">{title}</span>
                <span className={`rounded border px-1.5 py-0.5 text-[9px] font-medium ${TYPE[e.type]}`}>
                  {e.type === 'macro' ? dict.common.macro : dict.common.earnings}
                </span>
                <span className={`rounded border px-1.5 py-0.5 text-[9px] ${IMP[e.importance]}`}>
                  {e.importance === 'high' ? dict.common.high : e.importance === 'medium' ? dict.common.medium : dict.common.low}
                </span>
                {e.time !== 'TBD' && <span className="font-mono text-[9.5px] text-zinc-500">{e.time}</span>}
              </div>
              {!dense && <p className="mt-0.5 line-clamp-1 text-[11px] text-zinc-500">{detail}</p>}
            </div>
            {e.time === 'TBD' && <CalendarDays className="h-3.5 w-3.5 shrink-0 text-zinc-600" />}
          </>
        );
        return e.symbol ? (
          <Link key={e.id} href={href(locale, `/stocks/${e.symbol}`)} className="flex items-center gap-3 py-2.5 transition-colors hover:bg-zinc-800/25">
            {inner}
          </Link>
        ) : (
          <div key={e.id} className="flex items-center gap-3 py-2.5">
            {inner}
          </div>
        );
      })}
    </div>
  );
}
