import Link from 'next/link';
import { ArrowUpRight, BookOpen, CalendarDays, Gauge, LineChart, Newspaper, Table2 } from 'lucide-react';
import { href, type Locale } from '@/config/site';
import { getDict } from '@/i18n/dictionary';
import { asStatus } from '@/lib/status';
import { fmt } from '@/lib/format';
import { changeText } from '@/lib/indicator';
import { getIndicatorDefs, getIndicators, getNavLinks } from '@/lib/data';
import DirectoryFilter, { type DirectoryItem } from '@/components/DirectoryFilter';

const GROUP_ORDER = ['liquidity', 'sentiment', 'structure', 'crossAsset', 'macro', 'micro'] as const;

export default function NavView({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const defs = getIndicatorDefs();
  const values = getIndicators().indicators;

  const items: DirectoryItem[] = defs.map((d) => {
    const v = values[d.id];
    return {
      id: d.id,
      group: d.group,
      label: locale === 'zh' ? d.zh.label : d.en.label,
      sub: locale === 'zh' ? d.zh.subtext : d.en.subtext,
      value: v?.value !== null && v?.value !== undefined ? fmt(v.value, d.format) : '—',
      change: changeText(d, v?.change, v?.changePct),
      status: asStatus(v?.status),
      href: href(locale, `/indicator/${d.id}`),
    };
  });

  const groups = GROUP_ORDER.filter((g) => defs.some((d) => d.group === g)).map((g) => ({
    key: g,
    label: dict.directory[g as keyof typeof dict.directory] as string,
  }));

  const pages = [
    { icon: LineChart, label: locale === 'zh' ? '仪表盘' : 'Dashboard', path: '/' },
    { icon: Gauge, label: dict.screener.title, path: '/screener' },
    { icon: Table2, label: dict.stocks.title, path: '/stocks' },
    { icon: Table2, label: dict.sectors.title, path: '/stocks/sectors' },
    { icon: CalendarDays, label: dict.calendar.title, path: '/calendar' },
    { icon: Newspaper, label: dict.briefing.title, path: '/briefing' },
    { icon: BookOpen, label: dict.nav.directory, path: '/nav' },
  ];

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 lg:px-6">
      <div className="mb-6">
        <div className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400/80">
          <span className="h-px w-5 bg-emerald-500/60" />
          DIRECTORY
        </div>
        <h1 className="text-[26px] font-semibold tracking-tight text-zinc-50 sm:text-[30px]">{dict.directory.title}</h1>
        <p className="mt-1 text-[12.5px] text-zinc-500">{dict.directory.sub}</p>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {pages.map((p) => {
          const Icon = p.icon;
          return (
            <Link key={p.path} href={href(locale, p.path)} className="panel panel-hover group flex items-center gap-2 px-3 py-2.5">
              <Icon className="h-3.5 w-3.5 text-emerald-400/80" />
              <span className="truncate text-[11.5px] text-zinc-300 group-hover:text-white">{p.label}</span>
            </Link>
          );
        })}
      </div>

      <DirectoryFilter items={items} groups={groups} locale={locale} />

      <div className="mt-10 border-t border-zinc-800/70 pt-8">
        <h2 className="text-[13px] font-semibold uppercase tracking-wider text-zinc-400">
          {locale === 'zh' ? '权威数据源与工具' : 'Official data & research tools'}
        </h2>
        <p className="mt-1 text-[11px] text-zinc-500">
          {locale === 'zh' ? '终端数据的一手来源，全部免费公开。' : 'Primary sources behind the terminal — all free and public.'}
        </p>
        <div className="mt-4 grid gap-5 lg:grid-cols-2">
          {getNavLinks().map((g) => (
            <div key={g.group} className="panel p-4">
              <div className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                {locale === 'zh' ? g.groupZh : g.group}
              </div>
              <div className="divide-y divide-zinc-800/60">
                {g.items.map((it) => (
                  <a
                    key={it.href}
                    href={it.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-[12px] text-zinc-200 group-hover:text-emerald-300">
                        {locale === 'zh' ? it.labelZh : it.label}
                        <ArrowUpRight className="h-3 w-3 text-zinc-600 group-hover:text-emerald-400" />
                      </span>
                      <span className="mt-0.5 block text-[10.5px] leading-relaxed text-zinc-500">{locale === 'zh' ? it.descZh : it.desc}</span>
                    </span>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
