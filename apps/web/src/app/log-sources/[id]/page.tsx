import type { Metadata } from 'next';
import { LogSourceDetailView } from '@/modules/log-sources';

export const metadata: Metadata = { title: 'Log source' };

interface LogSourcePageProps {
  params: Promise<{ id: string }>;
}

export default async function LogSourcePage({ params }: LogSourcePageProps) {
  const { id } = await params;

  return <LogSourceDetailView logSourceId={id} />;
}
