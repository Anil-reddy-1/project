import { type ReactNode, useState } from 'react';
import { Sidebar } from '../Sidebar';
import { Header } from '../Header';

interface ShellProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
}

/** Admin shell: sidebar (drawer below 1024px) + top bar. Also wraps admin visits to other roles' routes. */
export function AdminShell({ children, title, subtitle }: ShellProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-paper">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="flex min-h-screen flex-col lg:pl-64">
        <Header title={title} subtitle={subtitle} onMenuClick={() => setOpen(true)} />
        <main className="flex-1 px-4 pb-8 pt-16 sm:px-5 lg:px-6">
          <div className="admin-page-enter mx-auto w-full max-w-[1400px] py-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
