'use client';

import AppShell from '@/components/AppShell';

export default function RootShellLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
