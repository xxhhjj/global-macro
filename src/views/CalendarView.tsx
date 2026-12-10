import { type Locale } from '@/config/site';
import { getDict } from '@/i18n/dictionary';
import { getCalendar } from '@/lib/data';
import { fmtDateTime } from '@/lib/format';
import CalendarClient from '@/components/CalendarClient';

export default function CalendarView({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const cal = getCalendar();

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 lg:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400/80">
            <span className="h-px w-5 bg-emerald-500/60" />
            CALENDAR
          </div>
          <h1 className="text-[26px] font-semibold tracking-tight text-zinc-50 sm:text-[30px]">{dict.calendar.title}</h1>
          <p className="mt-1 text-[12.5px] text-zinc-500">{dict.calendar.sub}</p>
        </div>
        <span className="text-[10.5px] text-zinc-500">
          {dict.common.updated} <span className="font-mono text-zinc-400">{fmtDateTime(cal.lastUpdated, locale)}</span>
        </span>
      </div>

      <CalendarClient events={cal.events} locale={locale} from={cal.from} />
    </div>
  );
}
