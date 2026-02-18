import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import DashboardClient from '@/components/DashboardClient';

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('token');

  if (!token) {
    redirect('/auth/login');
  }

  const payload = verifyToken(token.value);
  if (!payload) {
    redirect('/auth/login');
  }

  return <DashboardClient user={payload} />;
}
