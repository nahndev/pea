import type { Metadata } from 'next';
import { LookupCreateView } from '@/modules/lookups';

export const metadata: Metadata = { title: 'Add lookup' };

export default function CreateLookupPage() {
  return <LookupCreateView />;
}
