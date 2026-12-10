import type { Metadata } from 'next';
import CalendarView from '@/views/CalendarView';
import { pageMetadata } from '@/lib/meta';
import { getDict } from '@/i18n/dictionary';

export const metadata: Metadata = pageMetadata('en', '/calendar', { title: getDict('en').meta.calendar });

export default function Page() {
  return <CalendarView locale="en" />;
}
