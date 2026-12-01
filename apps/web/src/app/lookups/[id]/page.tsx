import type { Metadata } from 'next';
import { LookupDetailView } from '@/modules/lookups';

export const metadata: Metadata = { title: 'Lookup' };

interface LookupPageProps {
  params: Promise<{ id: string }>;
}

export default async function LookupPage({ params }: LookupPageProps) {
  const { id } = await params;

  return <LookupDetailView lookupId={id} />;
}
