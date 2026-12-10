'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import type { Locale } from '@/config/site';
import { getDict } from '@/i18n/dictionary';

export interface DirectoryItem {
  id: string;
  group: string;
  label: string;
  sub: string;
  value: string;
  change: string;
  status: 'success' | 'neutral' | 'warning' | 'danger';
  href: string;
}

const DOT: Record<string, string> = {
  success: 'bg-emerald-400',
  neutral: 'bg-zinc-400',
  warning: 'bg-amber-400',
  danger: 'bg-rose-400',
};

export default function DirectoryFilter({
  items,
  groups,
  locale,
}: {
  items: DirectoryItem[];
  groups: { key: string; label: string }[];
  locale: Locale;
}) {
  const dict = getDict(locale);
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('all');

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return items.filter((i) => {
      if (group !== 'all' && i.group !== group) return false;
      if (!term) return true;
      return `${i.label} ${i.sub} ${i.id}`.toLowerCase().includes(term);
    });
  }, [items, q, group]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 py-2">
          <Search className="h-3.5 w-3.5 text-zinc-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={dict.directory.filter}
            className="w-full bg-transparent text-[12.5px] text-zinc-200 outline-none placeholder:text-zinc-600"
          />
        </div>
        <div className="no-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto px-1">
          <button
            onClick={() => setGroup('all')}
            className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[11.5px] ${
              group === 'all' ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-zinc-800 text-zinc-400'
            }`}
          >
            {dict.common.all}
          </button>
          {groups.map((g) => (
            <button
              key={g.key}
              onClick={() => setGroup(g.key)}
              className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[11.5px] ${
                group === g.key ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-zinc-800 text-zinc-400'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-10 text-center text-[12px] text-zinc-500">{dict.directory.empty}</p>
      ) : (
        <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((i) => (
            <Link
              key={i.id}
              href={i.href}
              className="group flex items-center gap-3 rounded-lg border border-zinc-800/70 bg-zinc-900/30 px-3 py-2.5 hover:border-emerald-500/30 hover:bg-zinc-900/60"
            >
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT[i.status]}`} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] text-zinc-200 group-hover:text-white">{i.label}</span>
                <span className="block truncate text-[10.5px] text-zinc-500">{i.sub}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="tabular block font-mono text-[12px] text-zinc-100">{i.value}</span>
                <span className="tabular block font-mono text-[9.5px] text-zinc-500">{i.change}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
