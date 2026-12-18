import { networkParamsSchema } from '@/modules/network';
import { Dashboard } from '@/shared/components/dashboard';

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const { page } = networkParamsSchema.parse(await searchParams);
  return <Dashboard networkPage={page} />;
}
