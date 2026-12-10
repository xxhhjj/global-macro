import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getBriefing, getBriefingIndex } from '@/lib/data';
import { pageMetadata } from '@/lib/meta';
import BriefingView from '@/views/BriefingView';

export const dynamicParams = false;

export function generateStaticParams() {
  return getBriefingIndex().briefings.map((b) => ({ date: b.date }));
}

export async function generateMetadata({ params }: { params: Promise<{ date: string }> }): Promise<Metadata> {
  const { date } = await params;
  const b = getBriefing(date);
  if (!b) return {};
  return pageMetadata('zh', `/briefing/${date}`, { title: b.zh.title, description: b.zh.summary });
}

export default async function Page({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  if (!getBriefing(date)) notFound();
  return <BriefingView locale="zh" date={date} />;
}
