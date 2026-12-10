import type { Metadata } from 'next';
import HomeView from '@/views/HomeView';
import { pageMetadata } from '@/lib/meta';

export const metadata: Metadata = pageMetadata('en', '/');

export default function Page() {
  return <HomeView locale="en" />;
}
