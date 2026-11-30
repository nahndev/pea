import type { Metadata } from 'next';
import { ProfileView } from '@/modules/users';

export const metadata: Metadata = { title: 'My account' };

export default function MePage() {
  return <ProfileView />;
}
