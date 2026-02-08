import { Outlet } from 'react-router-dom';
import Sidebar from '@/components/layout/Sidebar';
import { cn } from '@/lib/utils';

export default function AppLayout() {
  return (
    <div className={cn('min-h-screen bg-background')}>
      <Sidebar />
      <main className={cn('ml-64 p-6')}>
        <Outlet />
      </main>
    </div>
  );
}
