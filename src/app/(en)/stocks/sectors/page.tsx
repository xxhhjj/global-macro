import type { Metadata } from 'next';
import SectorsView from '@/views/SectorsView';
import { pageMetadata } from '@/lib/meta';
import { getDict } from '@/i18n/dictionary';

export const metadata: Metadata = pageMetadata('en', '/stocks/sectors', { title: getDict('en').meta.sectors });

export default function Page() {
  return <SectorsView locale="en" />;
}
