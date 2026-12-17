'use client';

import dynamic from 'next/dynamic';
import { AdminGuard } from '@/components/AdminGuard';
import { AdminHeader } from '@/components/AdminHeader';

const AdminScreen = dynamic(() => import('@/screen/AdminScreen'), {
  loading: () => (
    <div className="admin-page" aria-busy="true">
      Loading admin tools…
    </div>
  ),
});

export default function Page() {
  return (
    <div className="admin-app">
      <AdminHeader />
      <AdminGuard>
        <AdminScreen />
      </AdminGuard>
    </div>
  );
}
