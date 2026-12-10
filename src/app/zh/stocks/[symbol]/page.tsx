import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getStockDefs } from '@/lib/data';
import { pageMetadata } from '@/lib/meta';
import StockView, { stockMeta } from '@/views/StockView';

export const dynamicParams = false;

export function generateStaticParams() {
  return getStockDefs().map((s) => ({ symbol: s.symbol }));
}

export async function generateMetadata({ params }: { params: Promise<{ symbol: string }> }): Promise<Metadata> {
  const { symbol } = await params;
  const meta = stockMeta('zh', symbol);
  if (!meta) return {};
  return pageMetadata('zh', `/stocks/${symbol}`, { title: `${meta.name} (${symbol})`, description: meta.description });
}

export default async function Page({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  if (!getStockDefs().some((s) => s.symbol === symbol)) notFound();
  return <StockView locale="zh" symbol={symbol} />;
}
