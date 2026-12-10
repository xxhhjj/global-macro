import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BookOpen, Radio, ShieldCheck, Sparkles } from 'lucide-react';
import { href, site, type Locale } from '@/config/site';
import { getDict } from '@/i18n/dictionary';
import {
  getBriefingIndex,
  getCalendar,
  getIndicatorContent,
  getIndicatorDefs,
  getIndicatorHistory,
  getIndicators,
  getLatestBriefing,
  getScreener,
  getSectorData,
} from '@/lib/data';
import { fmt, fmtDateTime } from '@/lib/format';
import { changeText, changeTone } from '@/lib/indicator';
import { asStatus, REGIME_TONE, statusLabel } from '@/lib/status';
import type { IndicatorDef } from '@/lib/types';
import SectionHeading from '@/components/SectionHeading';
import IndicatorCard from '@/components/IndicatorCard';
import Sparkline from '@/components/Sparkline';
import StatusBadge from '@/components/StatusBadge';
import Quadrant from '@/components/Quadrant';
import RiskRadar from '@/components/RiskRadar';
import EventList from '@/components/EventList';
import SectorTiles from '@/components/SectorTiles';

const TONE = { pos: 'text-emerald-400', neg: 'text-rose-400', flat: 'text-zinc-500' };

function KpiCard({ def, locale }: { def: IndicatorDef; locale: Locale }) {
  const dict = getDict(locale);
  const data = getIndicators();
  const v = data.indicators[def.id];
  const history = getIndicatorHistory(def.id).points.slice(-40).map((p) => p.value);
  const tone = changeTone(v?.change);
  const s = asStatus(v?.status);
  return (
    <Link href={href(locale, `/indicator/${def.id}`)} className="panel panel-hover group relative overflow-hidden p-4">
      <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${s === 'danger' ? 'via-rose-500/70' : s === 'warning' ? 'via-amber-500/70' : s === 'success' ? 'via-emerald-500/70' : 'via-zinc-500/50'} to-transparent`} />
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] font-medium text-zinc-300">{locale === 'zh' ? def.zh.label : def.en.label}</span>
        <StatusBadge status={v?.status} locale={locale} compact />
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <div className="tabular font-mono text-[30px] font-medium leading-none tracking-tight text-zinc-50">{fmt(v?.value, def.format)}</div>
          <div className="mt-1.5 text-[11px]">
            <span className={TONE[tone]}>{changeText(def, v?.change, v?.changePct)}</span>
            <span className="ml-1 text-zinc-600">1D</span>
          </div>
        </div>
        <div className="w-24 self-center opacity-70 transition-opacity group-hover:opacity-100">
          <Sparkline values={history} height={34} />
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between text-[10px] text-zinc-500">
        <span className="truncate">{locale === 'zh' ? def.zh.subtext : def.en.subtext}</span>
        <span className="ml-2 shrink-0 text-zinc-600">{statusLabel(s, locale)}</span>
      </div>
    </Link>
  );
}

export default function HomeView({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const defs = getIndicatorDefs();
  const data = getIndicators();
  const screener = getScreener();
  const calendar = getCalendar();
  const briefing = getLatestBriefing();
  const sectorData = Object.values(getSectorData().sectors);
  const content = getIndicatorContent();
  const briefings = getBriefingIndex().briefings;

  const today = calendar.from || new Date().toISOString().slice(0, 10);
  const upcoming = calendar.events.filter((e) => e.date >= today);
  const kpis = ['fear-greed', 'net-liquidity', 'tips10y', 'vix']
    .map((id) => defs.find((d) => d.id === id))
    .filter((d): d is IndicatorDef => Boolean(d));

  const groups: { key: string; title: string; sub: string; ids: string[] }[] = [
    {
      key: 'liquidity',
      title: dict.home.topicLiquidity,
      sub: dict.home.topicLiquiditySub,
      ids: defs.filter((d) => d.group === 'liquidity').map((d) => d.id),
    },
    {
      key: 'sentiment',
      title: dict.home.topicVol,
      sub: dict.home.topicVolSub,
      ids: defs.filter((d) => d.group === 'sentiment').map((d) => d.id),
    },
    {
      key: 'structure',
      title: dict.home.topicStructure,
      sub: dict.home.topicStructureSub,
      ids: defs.filter((d) => d.group === 'structure').map((d) => d.id),
    },
    {
      key: 'cross',
      title: dict.home.topicCross,
      sub: dict.home.topicCrossSub,
      ids: defs.filter((d) => d.group === 'crossAsset' || d.group === 'macro').map((d) => d.id),
    },
  ];

  const byId = new Map(defs.map((d) => [d.id, d]));
  const narrative = briefing
    ? {
        headline: locale === 'zh' ? briefing.zh.headline : briefing.en.headline,
        body: locale === 'zh' ? briefing.zh.executiveSummary : briefing.en.executiveSummary,
        summary: locale === 'zh' ? briefing.zh.summary : briefing.en.summary,
      }
    : {
        headline: locale === 'zh' ? '宏观信号每日重算，纪律优于预测' : 'Macro signals recomputed daily — process over prediction',
        body: locale === 'zh' ? '净流动性、实际利率、波动率与市场广度共同决定风险资产的贴现率。' : 'Net liquidity, real rates, volatility and breadth jointly set the discount rate for risk assets.',
        summary: '',
      };

  const regimeTone = REGIME_TONE[briefing?.regime ?? 'neutral'] ?? REGIME_TONE.neutral;
  const regimeLabel =
    briefing?.regime === 'risk-on'
      ? locale === 'zh'
        ? '风险偏好上行'
        : 'Risk-on'
      : briefing?.regime === 'risk-off'
        ? locale === 'zh'
          ? '风险收缩'
          : 'Risk-off'
        : locale === 'zh'
          ? '信号分化'
          : 'Mixed';

  const sectorsSorted = [...sectorData].sort((a, b) => (b.relativeStrength1m ?? -99) - (a.relativeStrength1m ?? -99));

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-4 lg:px-6">
      {/* Hero */}
      <section className="grid gap-5 py-8 lg:grid-cols-[1.55fr_1fr] lg:gap-8 lg:py-10">
        <div className="fade-up">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/[0.07] px-3 py-1 text-[10.5px] font-medium uppercase tracking-[0.16em] text-emerald-300">
            <span className="live-dot" />
            {dict.home.eyebrow}
          </div>
          <h1 className="mt-5 max-w-[19ch] text-[32px] font-semibold leading-[1.12] tracking-tight sm:text-[40px] lg:text-[46px]">
            <span className="text-gradient">{dict.home.heroTitle}</span>
          </h1>
          <p className="mt-4 max-w-xl text-[13.5px] leading-relaxed text-zinc-400">{dict.home.heroSub}</p>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <Link
              href={href(locale, '/screener')}
              className="group inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-[12.5px] font-semibold text-[#04110c] shadow-[0_10px_30px_-12px_rgba(16,185,129,0.9)] transition-colors hover:bg-emerald-400"
            >
              {dict.nav.screener}
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href={href(locale, '/stocks')}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-700/80 bg-zinc-900/60 px-4 py-2.5 text-[12.5px] font-medium text-zinc-200 transition-colors hover:border-zinc-600"
            >
              {dict.nav.stocks}
            </Link>
            <Link href={href(locale, '/briefing')} className="px-2 py-2.5 text-[12.5px] text-zinc-400 hover:text-emerald-300">
              {dict.nav.briefing} →
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] text-zinc-500">
            <span className="flex items-center gap-1.5"><Radio className="h-3.5 w-3.5 text-emerald-400" />{defs.length} {dict.home.indicators}</span>
            <span>46 {dict.home.stocksCount}</span>
            <span>11 {dict.home.sectorsCount}</span>
            <span className="font-mono">{dict.common.updated} {fmtDateTime(data.lastUpdated, locale)} UTC</span>
          </div>
        </div>

        <div className="panel fade-up relative overflow-hidden p-5">
          <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-emerald-500/10 blur-2xl" />
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">{dict.home.narrative}</span>
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${regimeTone}`}>{regimeLabel}</span>
          </div>
          <h2 className="mt-3 text-[17px] font-semibold leading-snug text-zinc-100">{narrative.headline}</h2>
          <p className="mt-2 line-clamp-4 text-[12px] leading-relaxed text-zinc-400">{narrative.body}</p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { label: locale === 'zh' ? '净流动性' : 'Net liq', v: data.indicators['net-liquidity']?.value, f: 'trillionUsd' },
              { label: '10Y', v: data.indicators['us10y']?.value, f: 'percent' },
              { label: 'VIX', v: data.indicators['vix']?.value, f: 'number2' },
            ].map((k) => (
              <div key={k.label} className="rounded-lg border border-zinc-800/80 bg-zinc-950/40 px-2.5 py-2">
                <div className="text-[9.5px] uppercase tracking-wider text-zinc-500">{k.label}</div>
                <div className="tabular mt-0.5 font-mono text-[14px] text-zinc-100">{fmt(k.v, k.f)}</div>
              </div>
            ))}
          </div>
          <Link href={href(locale, '/briefing')} className="mt-4 flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/40 px-3 py-2 text-[11.5px] text-zinc-300 hover:border-emerald-500/30 hover:text-emerald-300">
            <span className="flex items-center gap-1.5"><BookOpen className="h-3.5 w-3.5" />{dict.home.narrativeAuto}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* KPIs */}
      <section className="pb-4">
        <SectionHeading title={dict.home.kpiTitle} sub={dict.home.kpiSub} eyebrow="PULSE" />
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((d) => (
            <KpiCard key={d.id} def={d} locale={locale} />
          ))}
        </div>
      </section>

      {/* Regime + risk */}
      <section className="grid gap-4 py-6 lg:grid-cols-2">
        <div className="panel p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-semibold text-zinc-100">{dict.home.quadrantTitle}</h3>
              <p className="mt-0.5 text-[11px] text-zinc-500">{dict.home.quadrantSub}</p>
            </div>
            <span className="rounded-lg border border-emerald-500/25 bg-emerald-500/[0.07] px-2 py-1 text-[10.5px] text-emerald-300">
              {locale === 'zh' ? screener.regime.labelZh : screener.regime.label} · {screener.regime.confidence.toFixed(0)}%
            </span>
          </div>
          <Quadrant probabilities={screener.regime.probabilities} locale={locale} activeKey={screener.regime.quadrant} />
          <p className="mt-4 rounded-lg border border-zinc-800/70 bg-zinc-950/30 px-3 py-2.5 text-[11.5px] leading-relaxed text-zinc-400">
            {locale === 'zh' ? screener.regime.stanceZh : screener.regime.stanceEn}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[10.5px] text-zinc-500">
            <span>{dict.home.quadrantBase}: <b className="font-mono text-zinc-300">{screener.regime.baseEquity}%</b></span>
            <span>{dict.home.riskScore}: <b className="font-mono text-zinc-300">{screener.risk.score}</b></span>
            <Link href={href(locale, '/screener')} className="ml-auto text-emerald-400/90 hover:text-emerald-300">{dict.home.explore} →</Link>
          </div>
        </div>

        <div className="panel p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-semibold text-zinc-100">{dict.home.riskTitle}</h3>
              <p className="mt-0.5 text-[11px] text-zinc-500">{dict.home.riskSub}</p>
            </div>
            <ShieldCheck className="h-4 w-4 text-emerald-400/80" />
          </div>
          <RiskRadar risk={screener.risk} locale={locale} />
          <p className="mt-3 line-clamp-2 text-[10.5px] leading-relaxed text-zinc-500">
            {(locale === 'zh' ? screener.risk.notesZh : screener.risk.notesEn)[0]}
          </p>
        </div>
      </section>

      {/* Events + sectors */}
      <section className="grid gap-4 py-6 lg:grid-cols-[0.95fr_1.35fr]">
        <div className="panel p-5">
          <div className="mb-2 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-semibold text-zinc-100">{dict.home.eventsTitle}</h3>
              <p className="mt-0.5 text-[11px] text-zinc-500">{dict.home.eventsSub}</p>
            </div>
            <Link href={href(locale, '/calendar')} className="rounded-lg border border-zinc-800 px-2 py-1 text-[10.5px] text-zinc-400 hover:text-zinc-100">
              {dict.common.viewAll}
            </Link>
          </div>
          <EventList events={upcoming} locale={locale} limit={6} dense />
        </div>

        <div className="panel p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-semibold text-zinc-100">{dict.home.sectorsTitle}</h3>
              <p className="mt-0.5 text-[11px] text-zinc-500">{dict.home.sectorsSub}</p>
            </div>
            <Link href={href(locale, '/stocks/sectors')} className="rounded-lg border border-zinc-800 px-2 py-1 text-[10.5px] text-zinc-400 hover:text-zinc-100">
              {dict.common.viewAll}
            </Link>
          </div>
          <SectorTiles sectors={sectorsSorted} locale={locale} />
        </div>
      </section>

      {/* Topic sections */}
      {groups.map((g) => (
        <section key={g.key} className="py-6">
          <SectionHeading title={g.title} sub={g.sub} eyebrow={g.key.toUpperCase()} />
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {g.ids.map((id) => {
              const def = byId.get(id);
              if (!def) return null;
              const spark = getIndicatorHistory(id).points.slice(-30).map((p) => p.value);
              return <IndicatorCard key={id} def={def} value={data.indicators[id]} locale={locale} spark={spark} />;
            })}
          </div>
        </section>
      ))}

      {/* Knowledge base */}
      <section className="py-8">
        <SectionHeading
          title={dict.home.knowledgeTitle}
          sub={dict.home.knowledgeSub}
          eyebrow="WIKI"
          action={{ href: href(locale, '/nav'), label: dict.home.explore }}
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(['liquidity', 'sentiment', 'structure', 'crossAsset', 'macro', 'micro'] as const).map((group) => {
            const items = defs.filter((d) => d.group === group);
            if (!items.length) return null;
            const groupLabel =
              group === 'liquidity'
                ? dict.directory.liquidity
                : group === 'sentiment'
                  ? dict.directory.sentiment
                  : group === 'structure'
                    ? dict.directory.structure
                    : group === 'crossAsset'
                      ? dict.directory.crossAsset
                      : group === 'macro'
                        ? dict.directory.macro
                        : dict.directory.micro;
            return (
              <div key={group} className="panel p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">{groupLabel}</h3>
                  <span className="font-mono text-[10px] text-zinc-600">{items.length}</span>
                </div>
                <ul className="mt-2 divide-y divide-zinc-800/60">
                  {items.map((d) => {
                    const v = data.indicators[d.id];
                    const c = content[d.id];
                    return (
                      <li key={d.id}>
                        <Link href={href(locale, `/indicator/${d.id}`)} className="flex items-center justify-between gap-2 py-1.5 text-[11.5px] text-zinc-400 hover:text-emerald-300">
                          <span className="truncate">{locale === 'zh' ? d.zh.label : d.en.label}</span>
                          <span className="tabular shrink-0 font-mono text-[11px] text-zinc-300">
                            {v?.value !== null && v?.value !== undefined ? fmt(v.value, d.format) : (c ? '—' : '—')}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Trust */}
      <section className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="panel p-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <h3 className="text-[15px] font-semibold text-zinc-100">{dict.home.trustTitle}</h3>
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-zinc-400">{dict.home.trustBody}</p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {['CNBC', 'FRED', 'US Treasury', 'CBOE', 'CNN', 'GDPNow', 'multpl', 'TSMC'].map((s) => (
              <span key={s} className="rounded-md border border-zinc-800 bg-zinc-900/50 px-2 py-1 font-mono text-[10px] text-zinc-400">
                {s}
              </span>
            ))}
          </div>
        </div>
        <div className="panel grid grid-cols-3 divide-x divide-zinc-800/70 p-2">
          {[
            { k: defs.length, l: dict.home.indicators },
            { k: 46, l: dict.home.stocksCount },
            { k: 11, l: dict.home.sectorsCount },
          ].map((s) => (
            <div key={s.l} className="px-3 py-5 text-center">
              <div className="tabular font-mono text-[26px] font-medium text-zinc-50">{s.k}</div>
              <div className="mt-1 text-[10px] text-zinc-500">{s.l}</div>
            </div>
          ))}
          <div className="col-span-3 border-t border-zinc-800/70 px-3 py-3 text-center text-[10px] text-zinc-500">
            {briefings.length > 0
              ? `${locale === 'zh' ? '简报归档' : 'Briefings'}: ${briefings.length}`
              : locale === 'zh'
                ? '首期简报生成中'
                : 'First briefing pending'}{' '}
            · {site.name}
          </div>
        </div>
      </section>
    </div>
  );
}
