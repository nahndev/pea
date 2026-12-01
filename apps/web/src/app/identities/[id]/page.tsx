import type { Metadata } from 'next';
import { IdentityDetailView } from '@/modules/identities';

export const metadata: Metadata = { title: 'Identity' };

interface IdentityPageProps {
  params: Promise<{ id: string }>;
}

export default async function IdentityPage({ params }: IdentityPageProps) {
  const { id } = await params;

  return <IdentityDetailView identityId={id} />;
}
