import React from 'react';
import { Sidebar } from './Sidebar';
import { TopNavbar } from './TopNavbar';
import { useAuth } from '../../context/AuthContext';

interface AppLayoutProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  currentPath,
  onNavigate,
  children,
}) => {
  const { user } = useAuth();

  return (
    <div className="flex h-screen bg-surface-950 overflow-hidden text-slate-100">
      {/* Sidebar */}
      <Sidebar currentPath={currentPath} onNavigate={onNavigate} user={user} />

      {/* Main App Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNavbar onNavigate={onNavigate} />
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-surface-950/60">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
};
