import type { Metadata } from 'next';
import ScreenerView from '@/views/ScreenerView';
import { pageMetadata } from '@/lib/meta';
import { getDict } from '@/i18n/dictionary';

export const metadata: Metadata = pageMetadata('zh', '/screener', { title: getDict('zh').meta.screener });

export default function Page() {
  return <ScreenerView locale="zh" />;
}
