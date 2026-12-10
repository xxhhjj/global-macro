import type { Metadata } from 'next';
import CalendarView from '@/views/CalendarView';
import { pageMetadata } from '@/lib/meta';
import { getDict } from '@/i18n/dictionary';

export const metadata: Metadata = pageMetadata('zh', '/calendar', { title: getDict('zh').meta.calendar });

export default function Page() {
  return <CalendarView locale="zh" />;
}
