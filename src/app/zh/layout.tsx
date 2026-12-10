import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import RootShell from '@/components/RootShell';
import { rootMetadata } from '@/lib/meta';

export const metadata: Metadata = rootMetadata('zh');

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#08090c',
};

export default function ZhLayout({ children }: { children: ReactNode }) {
  return <RootShell locale="zh">{children}</RootShell>;
}
