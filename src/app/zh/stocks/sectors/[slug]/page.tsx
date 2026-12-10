import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSectorDefs } from '@/lib/data';
import { pageMetadata } from '@/lib/meta';
import SectorDetailView from '@/views/SectorDetailView';

export const dynamicParams = false;

export function generateStaticParams() {
  return getSectorDefs().map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const def = getSectorDefs().find((s) => s.slug === slug);
  if (!def) return {};
  return pageMetadata('zh', `/stocks/sectors/${slug}`, { title: def.nameZh, description: def.descZh });
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getSectorDefs().some((s) => s.slug === slug)) notFound();
  return <SectorDetailView locale="zh" slug={slug} />;
}
