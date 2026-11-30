import type { Metadata } from 'next';
import { LogSourceCreateView } from '@/modules/log-sources';

export const metadata: Metadata = { title: 'Add log source' };

export default function CreateLogSourcePage() {
  return <LogSourceCreateView />;
}
