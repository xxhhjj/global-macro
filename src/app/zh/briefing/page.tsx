import type { Metadata } from 'next';
import BriefingIndexView from '@/views/BriefingIndexView';
import { pageMetadata } from '@/lib/meta';
import { getDict } from '@/i18n/dictionary';

export const metadata: Metadata = pageMetadata('zh', '/briefing', { title: getDict('zh').meta.briefing });

export default function Page() {
  return <BriefingIndexView locale="zh" />;
}
