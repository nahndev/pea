import type { Metadata } from 'next';
import { DimensionDetailView } from '@/modules/dimensions';

export const metadata: Metadata = { title: 'Dimension' };

interface DimensionPageProps {
  params: Promise<{ id: string }>;
}

export default async function DimensionPage({ params }: DimensionPageProps) {
  const { id } = await params;

  return <DimensionDetailView dimensionId={id} />;
}
