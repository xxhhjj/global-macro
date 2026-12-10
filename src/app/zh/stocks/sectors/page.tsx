import type { Metadata } from 'next';
import SectorsView from '@/views/SectorsView';
import { pageMetadata } from '@/lib/meta';
import { getDict } from '@/i18n/dictionary';

export const metadata: Metadata = pageMetadata('zh', '/stocks/sectors', { title: getDict('zh').meta.sectors });

export default function Page() {
  return <SectorsView locale="zh" />;
}
