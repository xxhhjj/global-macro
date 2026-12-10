import '@/app/globals.css';
import type { ReactNode } from 'react';
import { type Locale } from '@/config/site';
import { getLastUpdated, getQuotes } from '@/lib/data';
import { getSearchIndex } from '@/lib/search';
import Header from './Header';
import TickerMarquee from './TickerMarquee';
import Footer from './Footer';

export default function RootShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <html lang={locale === 'zh' ? 'zh-CN' : 'en'}>
      <body className="min-h-screen bg-bg text-zinc-200 antialiased">
        <div className="flex min-h-screen flex-col">
          <Header locale={locale} updated={getLastUpdated()} searchIndex={getSearchIndex(locale)} />
          <TickerMarquee items={getQuotes().marquee} locale={locale} />
          <main className="flex-1">{children}</main>
          <Footer locale={locale} />
        </div>
      </body>
    </html>
  );
}
