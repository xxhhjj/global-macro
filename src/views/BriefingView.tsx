import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, AlertTriangle, CalendarClock, Radar, Sparkles } from 'lucide-react';
import { href, type Locale } from '@/config/site';
import { getDict } from '@/i18n/dictionary';
import { getBriefing, getBriefingIndex } from '@/lib/data';
import { fmtDateTime } from '@/lib/format';
import { REGIME_TONE } from '@/lib/status';

export default function BriefingView({ locale, date }: { locale: Locale; date: string }) {
  const dict = getDict(locale);
  const b = getBriefing(date);
  if (!b) notFound();
  const text = locale === 'zh' ? b.zh : b.en;
  const { briefings: index } = getBriefingIndex();
  const pos = index.findIndex((e) => e.date === b.date);
  const newer = pos > 0 ? index[pos - 1] : null;
  const older = pos >= 0 && pos < index.length - 1 ? index[pos + 1] : null;

  return (
    <div className="mx-auto max-w-[900px] px-4 py-8 lg:px-6">
      <nav className="mb-4 flex items-center gap-1.5 text-[11px] text-zinc-500">
        <Link href={href(locale, '/briefing')} className="inline-flex items-center gap-1 hover:text-zinc-300">
          <ArrowLeft className="h-3 w-3" /> {dict.briefing.backAll}
        </Link>
      </nav>

      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded border px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider ${REGIME_TONE[b.regime] ?? REGIME_TONE.neutral}`}>
          {b.regime}
        </span>
        <span className="font-mono text-[11px] text-zinc-500">{b.date}</span>
        <span className="text-[10px] text-zinc-600">
          {dict.common.updated} {fmtDateTime(b.generatedAt, locale)}
        </span>
      </div>
      <h1 className="mt-2.5 text-[26px] font-semibold leading-tight tracking-tight text-zinc-50 sm:text-[31px]">{text.title}</h1>
      <p className="mt-2 text-[15px] leading-snug text-zinc-300">{text.headline}</p>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {b.chips.map((c) => (
          <Link key={c.id} href={href(locale, `/indicator/${c.id}`)} className="panel panel-hover group px-3.5 py-3">
            <div className="text-[9.5px] uppercase tracking-wider text-zinc-500">{locale === 'zh' ? c.label : c.labelEn}</div>
            <div className="tabular mt-0.5 font-mono text-[17px] font-semibold text-zinc-100 group-hover:text-emerald-300">{c.value}</div>
          </Link>
        ))}
      </div>

      <article className="mt-6 space-y-6">
        <section className="panel p-5 sm:p-6">
          <div className="mb-2.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-400/80">
            <Sparkles className="h-3.5 w-3.5" /> {dict.briefing.executive}
          </div>
          <p className="text-[13.5px] leading-relaxed text-zinc-300">{text.executiveSummary}</p>
        </section>

        <section className="panel p-5 sm:p-6">
          <div className="mb-3.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-400/80">
            <Radar className="h-3.5 w-3.5" /> {dict.briefing.observations}
          </div>
          <ol className="space-y-3">
            {text.observations.map((o, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-zinc-700 font-mono text-[10px] text-zinc-400">
                  {i + 1}
                </span>
                <p className="text-[12.5px] leading-relaxed text-zinc-400">{o}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          <section className="panel p-5">
            <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-400/80">
              <CalendarClock className="h-3.5 w-3.5" /> {dict.briefing.catalysts}
            </div>
            <p className="text-[12px] leading-relaxed text-zinc-400">{text.catalysts}</p>
          </section>
          <section className="panel p-5">
            <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-rose-400/80">
              <AlertTriangle className="h-3.5 w-3.5" /> {dict.briefing.riskNote}
            </div>
            <p className="text-[12px] leading-relaxed text-zinc-500">{text.riskNote}</p>
          </section>
        </div>
      </article>

      <div className="mt-7 flex items-center justify-between border-t border-zinc-800/70 pt-4">
        {older ? (
          <Link href={href(locale, `/briefing/${older.date}`)} className="flex items-center gap-1.5 text-[11.5px] text-zinc-400 hover:text-emerald-300">
            <ArrowLeft className="h-3.5 w-3.5" /> {older.date}
          </Link>
        ) : (
          <span />
        )}
        {newer ? (
          <Link href={href(locale, `/briefing/${newer.date}`)} className="flex items-center gap-1.5 text-[11.5px] text-zinc-400 hover:text-emerald-300">
            {newer.date} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <span />
        )}
      </div>
    </div>
  );
}
