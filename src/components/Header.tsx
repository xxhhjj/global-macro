'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Command, Menu, RefreshCw, Search, X } from 'lucide-react';
import { getDict } from '@/i18n/dictionary';
import { href, site, type Locale } from '@/config/site';
import { fmtDateTime } from '@/lib/format';

export interface SearchItem {
  label: string;
  sub: string;
  href: string;
  kind: 'stock' | 'indicator' | 'sector' | 'page';
}

export default function Header({
  locale,
  updated,
  searchIndex,
}: {
  locale: Locale;
  updated: string | null;
  searchIndex: SearchItem[];
}) {
  const dict = getDict(locale);
  const pathname = usePathname() ?? '/';
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [q, setQ] = useState('');

  const nav = useMemo(
    () => [
      { key: 'home', label: dict.nav.home, href: href(locale, '/') },
      { key: 'screener', label: dict.nav.screener, href: href(locale, '/screener') },
      { key: 'stocks', label: dict.nav.stocks, href: href(locale, '/stocks') },
      { key: 'directory', label: dict.nav.directory, href: href(locale, '/nav') },
      { key: 'calendar', label: dict.nav.calendar, href: href(locale, '/calendar') },
      { key: 'briefing', label: dict.nav.briefing, href: href(locale, '/briefing') },
    ],
    [dict, locale],
  );

  const isActive = (key: string) => {
    const base = key === 'home' ? href(locale, '/') : nav.find((n) => n.key === key)!.href;
    if (key === 'home') return pathname === '/' || pathname === '/zh' || pathname === '/zh/';
    return pathname.startsWith(base);
  };

  const otherLocale: Locale = locale === 'zh' ? 'en' : 'zh';
  const bare = pathname.replace(/^\/zh(?=\/|$)/, '') || '/';
  const switchHref = otherLocale === 'zh' ? `/zh${bare === '/' ? '' : bare}` : bare;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    setSearchOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return searchIndex.slice(0, 8);
    return searchIndex
      .filter((i) => `${i.label} ${i.sub}`.toLowerCase().includes(term))
      .slice(0, 14);
  }, [q, searchIndex]);

  const kindLabel = (kind: SearchItem['kind']) =>
    kind === 'stock' ? (locale === 'zh' ? '个股' : 'Stock') : kind === 'indicator' ? (locale === 'zh' ? '指标' : 'Indicator') : kind === 'sector' ? (locale === 'zh' ? '行业' : 'Sector') : locale === 'zh' ? '页面' : 'Page';

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800/70 bg-[#08090c]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-4 lg:px-6">
        <Link href={href(locale, '/')} className="group flex shrink-0 items-center gap-2.5">
          <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-sky-500 shadow-[0_0_24px_-6px_rgba(16,185,129,0.8)]">
            <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#07110d]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 17l5-6 4 3 5-7 4 4" />
              <path d="M3 21h18" opacity="0.45" />
            </svg>
          </span>
          <span className="leading-tight">
            <span className="block text-[15px] font-semibold tracking-tight text-zinc-100 group-hover:text-white">
              {locale === 'zh' ? site.nameZh : site.name}
            </span>
            <span className="hidden text-[10px] font-medium uppercase tracking-[0.16em] text-zinc-500 xl:block">
              {locale === 'zh' ? 'US Macro Terminal' : site.taglineZh}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex">
          {nav.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className={`rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                isActive(item.key)
                  ? 'bg-zinc-800/80 text-zinc-100'
                  : 'text-zinc-400 hover:bg-zinc-800/40 hover:text-zinc-200'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 py-1.5 text-xs text-zinc-500 transition-colors hover:border-zinc-700 hover:text-zinc-300 md:flex"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="max-w-[180px] truncate">{dict.common.searchPlaceholder}</span>
            <kbd className="ml-1 rounded border border-zinc-700/70 bg-zinc-800/80 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
              <Command className="mr-0.5 inline h-2.5 w-2.5" />K
            </kbd>
          </button>

          <div className="hidden flex-col items-end leading-tight xl:flex">
            <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-zinc-500">
              <span className="live-dot" /> {dict.common.updated}
            </span>
            <span className="tabular font-mono text-[11px] text-zinc-400">{fmtDateTime(updated, locale)} UTC</span>
          </div>

          <Link
            href={switchHref}
            title={dict.common.language}
            className="grid h-8 place-items-center rounded-lg border border-zinc-800 bg-zinc-900/50 px-2.5 text-[11px] font-semibold text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white"
          >
            {locale === 'zh' ? 'EN' : '中文'}
          </Link>

          <button
            type="button"
            onClick={() => window.location.reload()}
            title={dict.common.refresh}
            className="hidden h-8 w-8 place-items-center rounded-lg border border-zinc-800 bg-zinc-900/50 text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100 sm:grid"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="grid h-8 w-8 place-items-center rounded-lg border border-zinc-800 bg-zinc-900/50 text-zinc-300 lg:hidden"
            aria-label="Menu"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-zinc-800/70 bg-[#0a0b0e] lg:hidden">
          <div className="mx-auto max-w-[1440px] px-4 py-3">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setSearchOpen(true);
              }}
              className="mb-3 flex w-full items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2.5 text-sm text-zinc-500"
            >
              <Search className="h-4 w-4" /> {dict.common.searchPlaceholder}
            </button>
            <div className="grid gap-1">
              {nav.map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`rounded-lg px-3 py-2.5 text-sm ${
                    isActive(item.key) ? 'bg-zinc-800/80 text-white' : 'text-zinc-300'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {searchOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSearchOpen(false);
          }}
        >
          <div className="mx-auto mt-[10vh] w-[min(92vw,600px)] overflow-hidden rounded-2xl border border-zinc-700/60 bg-[#0c0d10] shadow-2xl shadow-black/60">
            <div className="flex items-center gap-3 border-b border-zinc-800 px-4 py-3.5">
              <Search className="h-4 w-4 text-zinc-500" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && results[0]) {
                    window.location.href = results[0].href;
                  }
                }}
                placeholder={dict.common.searchPlaceholder}
                className="flex-1 bg-transparent text-sm text-zinc-100 outline-none placeholder:text-zinc-600"
              />
              <button onClick={() => setSearchOpen(false)} className="rounded border border-zinc-700 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
                ESC
              </button>
            </div>
            <div className="max-h-[52vh] overflow-y-auto p-2">
              {results.length === 0 && (
                <div className="px-3 py-8 text-center text-sm text-zinc-500">{dict.common.searchEmpty}</div>
              )}
              {results.map((r) => (
                <Link
                  key={`${r.kind}-${r.href}-${r.label}`}
                  href={r.href}
                  onClick={() => setSearchOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-zinc-800/60"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-zinc-700/60 bg-zinc-800/60 text-[10px] font-semibold text-zinc-300">
                    {r.kind === 'stock' ? r.label.slice(0, 4) : r.kind === 'indicator' ? 'IDX' : r.kind === 'sector' ? 'SEC' : 'PG'}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-zinc-100">{r.label}</span>
                    <span className="block truncate text-[11px] text-zinc-500">{r.sub}</span>
                  </span>
                  <span className="rounded border border-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-500">{kindLabel(r.kind)}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-zinc-600" />
                </Link>
              ))}
            </div>
            <div className="border-t border-zinc-800 px-4 py-2 text-[10px] text-zinc-600">{dict.common.searchHint}</div>
          </div>
        </div>
      )}
    </header>
  );
}
