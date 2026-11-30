import type { Metadata } from 'next';
import { JobCreateView } from '@/modules/jobs';

export const metadata: Metadata = { title: 'Add job' };

export default function CreateJobPage() {
  return <JobCreateView />;
}
