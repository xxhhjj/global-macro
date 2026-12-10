import Link from 'next/link';
import { href, site, type Locale } from '@/config/site';
import { getDict } from '@/i18n/dictionary';

export default function Footer({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const year = new Date().getFullYear();
  const nav = [
    { label: dict.nav.home, path: '/' },
    { label: dict.nav.screener, path: '/screener' },
    { label: dict.nav.stocks, path: '/stocks' },
    { label: dict.nav.directory, path: '/nav' },
    { label: dict.nav.calendar, path: '/calendar' },
    { label: dict.nav.briefing, path: '/briefing' },
  ];
  return (
    <footer className="mt-20 border-t border-zinc-800/70 bg-[#07080a]">
      <div className="mx-auto max-w-[1440px] px-4 py-12 lg:px-6">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-emerald-400 to-sky-500 text-[#07110d]">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 17l5-6 4 3 5-7 4 4" />
                </svg>
              </span>
              <span className="text-sm font-semibold text-zinc-100">{locale === 'zh' ? site.nameZh : site.name}</span>
            </div>
            <p className="mt-4 max-w-sm text-[12px] leading-relaxed text-zinc-500">
              {locale === 'zh' ? site.descriptionZh : site.description}
            </p>
            <p className="mt-4 text-[11px] text-zinc-600">{dict.footer.builtWith}</p>
          </div>

          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">{locale === 'zh' ? '页面' : 'Pages'}</h4>
            <ul className="mt-3 space-y-2">
              {nav.map((n) => (
                <li key={n.path}>
                  <Link href={href(locale, n.path)} className="text-[12.5px] text-zinc-400 hover:text-emerald-300">
                    {n.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href={href(locale, '/llms.txt')} className="text-[12.5px] text-zinc-400 hover:text-emerald-300">
                  llms.txt
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">{locale === 'zh' ? '数据源' : 'Data'}</h4>
            <ul className="mt-3 space-y-2 text-[12.5px] text-zinc-400">
              <li><a href="https://fred.stlouisfed.org/" target="_blank" rel="noreferrer" className="hover:text-emerald-300">FRED</a></li>
              <li><a href="https://home.treasury.gov/" target="_blank" rel="noreferrer" className="hover:text-emerald-300">{locale === 'zh' ? '美国财政部' : 'US Treasury'}</a></li>
              <li><a href="https://www.cboe.com/" target="_blank" rel="noreferrer" className="hover:text-emerald-300">CBOE</a></li>
              <li><a href="https://www.cnn.com/markets/fear-and-greed" target="_blank" rel="noreferrer" className="hover:text-emerald-300">CNN Fear &amp; Greed</a></li>
              <li><a href="https://www.atlantafed.org/cqer/research/gdpnow" target="_blank" rel="noreferrer" className="hover:text-emerald-300">GDPNow</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">{locale === 'zh' ? '关于' : 'About'}</h4>
            <ul className="mt-3 space-y-2 text-[12.5px] text-zinc-400">
              <li>
                <a href={`mailto:${site.email}`} className="hover:text-emerald-300">{dict.footer.contact}</a>
              </li>
              <li>
                <Link href={href(locale, '/nav')} className="hover:text-emerald-300">{dict.footer.directory}</Link>
              </li>
              <li className="text-zinc-600">{dict.footer.privacy}</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-zinc-800/70 pt-6">
          <h5 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">{dict.footer.disclaimerTitle}</h5>
          <p className="mt-2 max-w-4xl text-[11px] leading-relaxed text-zinc-600">{dict.footer.disclaimer}</p>
          <div className="mt-5 flex flex-col gap-2 text-[11px] text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
            <span>© {year} {locale === 'zh' ? site.nameZh : site.name}. {dict.footer.copyright}</span>
            <span className="font-mono">SPX · NDX · VIX · DXY · US10Y · BTC</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
