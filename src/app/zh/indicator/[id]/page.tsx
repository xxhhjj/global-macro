import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getIndicatorDefs } from '@/lib/data';
import { pageMetadata } from '@/lib/meta';
import IndicatorView, { indicatorMeta } from '@/views/IndicatorView';

export const dynamicParams = false;

export function generateStaticParams() {
  return getIndicatorDefs().map((d) => ({ id: d.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const meta = indicatorMeta('zh', id);
  if (!meta.def) return {};
  return pageMetadata('zh', `/indicator/${id}`, { title: meta.label, description: meta.description });
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getIndicatorDefs().some((d) => d.id === id)) notFound();
  return <IndicatorView locale="zh" id={id} />;
}
