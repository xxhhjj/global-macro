'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, List, CalendarDays } from 'lucide-react';
import type { CalendarEvent } from '@/lib/types';
import type { Locale } from '@/config/site';
import { getDict } from '@/i18n/dictionary';
import EventList from './EventList';

const IMP_DOT: Record<string, string> = {
  high: 'bg-rose-400',
  medium: 'bg-amber-400',
  low: 'bg-zinc-500',
};

export default function CalendarClient({
  events,
  locale,
  from,
}: {
  events: CalendarEvent[];
  locale: Locale;
  from: string;
}) {
  const dict = getDict(locale);
  const base = new Date(`${from}T00:00:00Z`);
  const [offset, setOffset] = useState(0);
  const [view, setView] = useState<'month' | 'list'>('month');
  const [selected, setSelected] = useState<string | null>(null);

  const viewDate = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + offset, 1));
  const year = viewDate.getUTCFullYear();
  const month = viewDate.getUTCMonth();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();

  const byDate = useMemo(() => {
    const m = new Map<string, CalendarEvent[]>();
    for (const e of events) {
      if (!m.has(e.date)) m.set(e.date, []);
      m.get(e.date)!.push(e);
    }
    return m;
  }, [events]);

  const cells: (string | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const weekdays =
    locale === 'zh' ? ['日', '一', '二', '三', '四', '五', '六'] : ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const monthLabel = viewDate.toLocaleDateString(locale === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
  const selectedEvents = selected ? byDate.get(selected) ?? [] : [];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button onClick={() => setOffset((o) => o - 1)} className="grid h-8 w-8 place-items-center rounded-lg border border-zinc-800 text-zinc-400 hover:text-zinc-100">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[130px] text-center text-[13px] font-medium text-zinc-200">{monthLabel}</span>
          <button onClick={() => setOffset((o) => o + 1)} className="grid h-8 w-8 place-items-center rounded-lg border border-zinc-800 text-zinc-400 hover:text-zinc-100">
            <ChevronRight className="h-4 w-4" />
          </button>
          {offset !== 0 && (
            <button onClick={() => setOffset(0)} className="ml-1 rounded-lg border border-zinc-800 px-2 py-1.5 text-[11px] text-zinc-400 hover:text-zinc-200">
              {dict.calendar.today}
            </button>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 text-[10px] text-zinc-500 sm:flex">
            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-rose-400" />{dict.common.high}</span>
            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-amber-400" />{dict.common.medium}</span>
            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-zinc-500" />{dict.common.low}</span>
          </div>
          <div className="flex items-center rounded-lg border border-zinc-800 p-0.5">
            <button onClick={() => setView('month')} className={`grid h-7 w-7 place-items-center rounded-md ${view === 'month' ? 'bg-zinc-700/70 text-zinc-100' : 'text-zinc-500'}`} aria-label="Month">
              <CalendarDays className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => setView('list')} className={`grid h-7 w-7 place-items-center rounded-md ${view === 'list' ? 'bg-zinc-700/70 text-zinc-100' : 'text-zinc-500'}`} aria-label="List">
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {view === 'month' ? (
        <div>
          <div className="grid grid-cols-7 border-b border-zinc-800/80 pb-1.5">
            {weekdays.map((w) => (
              <div key={w} className="text-center text-[9.5px] font-medium uppercase tracking-wider text-zinc-600">
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((date, i) => {
              if (!date) return <div key={`b-${i}`} className="min-h-[76px] border-b border-r border-zinc-800/40" />;
              const day = Number(date.slice(8));
              const evts = byDate.get(date) ?? [];
              const isToday = date === from;
              const isSel = date === selected;
              return (
                <button
                  key={date}
                  onClick={() => setSelected(date)}
                  className={`min-h-[76px] border-b border-r border-zinc-800/40 p-1.5 text-left transition-colors ${
                    isSel ? 'bg-emerald-500/[0.07]' : 'hover:bg-zinc-800/30'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`grid h-5 w-5 place-items-center rounded-full font-mono text-[10px] ${
                        isToday ? 'bg-emerald-500/20 text-emerald-300' : 'text-zinc-400'
                      }`}
                    >
                      {day}
                    </span>
                    {evts.length > 0 && (
                      <span className="flex gap-0.5">
                        {evts.slice(0, 3).map((e) => (
                          <span key={e.id} className={`h-1 w-1 rounded-full ${IMP_DOT[e.importance]}`} />
                        ))}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {evts.slice(0, 2).map((e) => (
                      <div key={e.id} className="truncate text-[9.5px] leading-tight text-zinc-400">
                        {locale === 'zh' ? e.titleZh : e.title}
                      </div>
                    ))}
                    {evts.length > 2 && <div className="text-[9px] text-zinc-600">+{evts.length - 2}</div>}
                  </div>
                </button>
              );
            })}
          </div>
          {selected && (
            <div className="mt-4 rounded-xl border border-zinc-800/80 bg-zinc-900/30 p-3">
              <div className="mb-1 font-mono text-[11px] text-zinc-500">{selected}</div>
              <EventList events={selectedEvents} locale={locale} />
            </div>
          )}
        </div>
      ) : (
        <EventList events={events} locale={locale} />
      )}
    </div>
  );
}
