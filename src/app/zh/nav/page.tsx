import type { Metadata } from 'next';
import NavView from '@/views/NavView';
import { pageMetadata } from '@/lib/meta';
import { getDict } from '@/i18n/dictionary';

export const metadata: Metadata = pageMetadata('zh', '/nav', { title: getDict('zh').meta.directory });

export default function Page() {
  return <NavView locale="zh" />;
}
