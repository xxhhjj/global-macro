import Link from 'next/link';
import { ArrowRight, CandlestickChart } from 'lucide-react';
import { href, type Locale } from '@/config/site';
import { getDict } from '@/i18n/dictionary';
import { getBriefingIndex } from '@/lib/data';
import { REGIME_TONE } from '@/lib/status';

export default function BriefingIndexView({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const { briefings: entries } = getBriefingIndex();
  const [latest, ...rest] = entries;

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-8 lg:px-6">
      <div className="mb-6">
        <div className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400/80">
          <span className="h-px w-5 bg-emerald-500/60" />
          BRIEFINGS
        </div>
        <h1 className="text-[26px] font-semibold tracking-tight text-zinc-50 sm:text-[30px]">{dict.briefing.title}</h1>
        <p className="mt-1 text-[12.5px] text-zinc-500">{dict.briefing.sub}</p>
      </div>

      {!latest ? (
        <div className="panel px-6 py-14 text-center text-[12px] text-zinc-500">{dict.briefing.none}</div>
      ) : (
        <>
          <Link
            href={href(locale, `/briefing/${latest.date}`)}
            className="panel panel-hover group block overflow-hidden p-6 sm:p-7"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-emerald-300">
                {dict.briefing.latest}
              </span>
              {latest.regime && (
                <span className={`rounded border px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider ${REGIME_TONE[latest.regime] ?? REGIME_TONE.neutral}`}>
                  {latest.regime}
                </span>
              )}
              <span className="font-mono text-[10.5px] text-zinc-500">{latest.date}</span>
            </div>
            <h2 className="mt-3 text-[21px] font-semibold leading-snug tracking-tight text-zinc-50 group-hover:text-emerald-200 sm:text-[24px]">
              {locale === 'zh' ? latest.title : (latest.titleEn ?? latest.title)}
            </h2>
            <p className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-zinc-400">
              {locale === 'zh' ? latest.summary : (latest.summaryEn ?? latest.summary)}
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-emerald-400">
              {dict.briefing.readFull} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>

          {rest.length > 0 && (
            <div className="mt-7">
              <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{dict.briefing.archive}</h2>
              <div className="space-y-2">
                {rest.map((e) => (
                  <Link key={e.date} href={href(locale, `/briefing/${e.date}`)} className="panel panel-hover group flex items-start gap-4 p-4">
                    <div className="flex w-20 shrink-0 flex-col items-center rounded-lg border border-zinc-800 bg-zinc-950/50 py-2">
                      <CandlestickChart className="mb-1 h-3.5 w-3.5 text-zinc-500" />
                      <span className="font-mono text-[10.5px] text-zinc-400">{e.date.slice(5)}</span>
                      <span className="font-mono text-[9px] text-zinc-600">{e.date.slice(0, 4)}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] text-zinc-200 group-hover:text-emerald-300">{locale === 'zh' ? e.title : (e.titleEn ?? e.title)}</div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-zinc-500">{locale === 'zh' ? e.summary : (e.summaryEn ?? e.summary)}</p>
                    </div>
                    <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-zinc-600 group-hover:text-emerald-400" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
