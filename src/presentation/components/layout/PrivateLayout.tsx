import React, { useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { WorkspaceBackgroundLayer } from './WorkspaceBackgroundLayer';
import { useAuthStore } from '../../auth/store/useAuthStore';
import { SosEmergencyBanner } from '../../notifications/components/SosEmergencyBanner';
import { SecurityUnlockModal } from '../../security/components/SecurityUnlockModal';

export const PrivateLayout: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex h-screen bg-platinum dark:bg-obsidian text-obsidian dark:text-platinum overflow-hidden font-montserrat transition-colors duration-200">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="relative flex-1 flex flex-col w-full min-w-0 overflow-hidden">
        <WorkspaceBackgroundLayer />

        <div className="relative z-10 flex-1 flex flex-col w-full min-w-0 min-h-0">
          <SosEmergencyBanner />
          <Header onMenuClick={() => setIsSidebarOpen(true)} />

          <main className="flex-1 overflow-y-auto p-4 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>

      <SecurityUnlockModal />
    </div>
  );
};
