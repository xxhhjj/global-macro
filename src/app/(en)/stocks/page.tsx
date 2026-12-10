import type { Metadata } from 'next';
import StocksView from '@/views/StocksView';
import { pageMetadata } from '@/lib/meta';
import { getDict } from '@/i18n/dictionary';

export const metadata: Metadata = pageMetadata('en', '/stocks', { title: getDict('en').meta.stocks });

export default function Page() {
  return <StocksView locale="en" />;
}
