import type { Metadata } from 'next';
import { site, type Locale } from '@/config/site';

const abs = (path: string) => `${site.url}${path === '/' ? '' : path}`;
const absZh = (path: string) => `${site.url}${path === '/' ? '/zh/' : `/zh${path}`}`;

export function pageMetadata(
  locale: Locale,
  path: string,
  opts: { title?: string; description?: string } = {},
): Metadata {
  const name = locale === 'zh' ? site.nameZh : site.name;
  const tagline = locale === 'zh' ? site.taglineZh : site.tagline;
  const description = opts.description ?? (locale === 'zh' ? site.descriptionZh : site.description);
  const title = opts.title ? `${opts.title} · ${name}` : `${name} — ${tagline}`;
  return {
    metadataBase: new URL(site.url),
    title,
    description,
    alternates: {
      canonical: locale === 'zh' ? absZh(path) : abs(path),
      languages: { en: abs(path), 'zh-CN': absZh(path), 'x-default': abs(path) },
    },
    openGraph: {
      title,
      description,
      siteName: name,
      url: locale === 'zh' ? absZh(path) : abs(path),
      type: 'website',
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export const rootMetadata = (locale: Locale): Metadata => ({
  ...pageMetadata(locale, '/'),
  title: {
    default: locale === 'zh' ? `${site.nameZh} — ${site.taglineZh}` : `${site.name} — ${site.tagline}`,
    template: `%s · ${locale === 'zh' ? site.nameZh : site.name}`,
  },
});
