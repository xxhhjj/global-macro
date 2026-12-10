export const site = {
  name: 'Macro Terminal',
  nameZh: '宏观终端',
  mark: 'MT',
  tagline: 'US Stock Daily Macro Terminal',
  taglineZh: '美股日度宏观终端',
  description:
    'Institutional-grade US equity macro terminal: Fed net liquidity, real yields, volatility, market breadth, cross-asset radar and sector rotation.',
  descriptionZh:
    '机构级美股日度宏观终端：美联储净流动性、实际利率、波动率、市场广度、跨资产雷达与行业轮动。',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://example.github.io',
  email: 'hello@example.com',
  twitter: '',
  owner: 'Macro Terminal Research',
};

export const locales = ['en', 'zh'] as const;
export type Locale = (typeof locales)[number];

export const localePrefix = (locale: Locale) => (locale === 'zh' ? '/zh' : '');
export const otherLocale = (locale: Locale): Locale => (locale === 'zh' ? 'en' : 'zh');

export function href(locale: Locale, path: string) {
  const clean = path === '/' ? '' : path.startsWith('/') ? path : `/${path}`;
  return `${localePrefix(locale)}${clean}` || '/';
}
