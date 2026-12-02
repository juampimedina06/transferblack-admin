import React from 'react';
import { Menu, LogOut, Sun, Moon, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useAuthStore } from '../../auth/store/useAuthStore';
import { useUIStore } from '../../store/useUIStore';
import { useLocation, useNavigate } from 'react-router-dom';
import { GlobalSearch } from './GlobalSearch';
import { getPageTitle } from './pageTitles';
import { NotificationBell } from '../../notifications/components/NotificationBell';
import { VaultStatusButton } from '../../security/components/VaultStatusButton';
import { useSecurityVaultStore } from '../../security/store/useSecurityVaultStore';

interface HeaderProps {
  onMenuClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const { theme, toggleTheme, isSidebarCollapsed, toggleSidebarCollapsed } = useUIStore();
  const { pathname } = useLocation();
  const pageTitle = getPageTitle(pathname);

  React.useEffect(() => {
    document.title = `${pageTitle} · Transfer Black`;
  }, [pageTitle]);

  const handleLogout = () => {
    useSecurityVaultStore.getState().lock();
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="h-16 bg-white/90 dark:bg-obsidian-card/90 backdrop-blur-xl border-b border-charcoal/15 dark:border-charcoal flex items-center justify-between px-4 lg:px-8 z-30 sticky top-0 transition-colors duration-200">
      <div className="flex items-center gap-3">
        {/* Mobile menu trigger */}
        <button 
          onClick={onMenuClick}
          className="lg:hidden p-2 text-obsidian/70 dark:text-ash hover:bg-charcoal/5 dark:hover:bg-mineral-field rounded-xl"
          aria-label="Abrir menú"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Desktop collapse sidebar toggle button */}
        <button
          onClick={toggleSidebarCollapsed}
          className="hidden lg:flex p-2 text-ash-muted dark:text-ash hover:text-obsidian dark:hover:text-platinum hover:bg-charcoal/5 dark:hover:bg-mineral-field rounded-xl transition-colors"
          title={isSidebarCollapsed ? "Expandir barra lateral" : "Minimizar barra lateral"}
          aria-label={isSidebarCollapsed ? "Expandir barra lateral" : "Minimizar barra lateral"}
        >
          {isSidebarCollapsed ? (
            <PanelLeftOpen className="w-5 h-5" />
          ) : (
            <PanelLeftClose className="w-5 h-5" />
          )}
        </button>

        <h1 className="font-display text-lg font-bold text-obsidian dark:text-platinum hidden sm:block tracking-tight">
          {pageTitle}
        </h1>
      </div>

      <div className="flex items-center gap-2 lg:gap-4">
        <GlobalSearch />

        {/* Modo Privado / Bóveda de Seguridad */}
        <VaultStatusButton />

        {/* Centro de Notificaciones Operativas */}
        <NotificationBell />

        {/* Theme Toggle (Dark / Light) */}
        <button
          onClick={toggleTheme}
          className="p-2 text-ash-muted dark:text-ash hover:text-obsidian dark:hover:text-platinum hover:bg-charcoal/5 dark:hover:bg-mineral-field rounded-xl transition-all flex items-center justify-center"
          title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          aria-label="Cambiar tema"
        >
          {theme === 'dark' ? (
            <Sun className="w-5 h-5 text-champagne-gold hover:rotate-45 transition-transform duration-300" />
          ) : (
            <Moon className="w-5 h-5 text-obsidian/70 hover:-rotate-12 transition-transform duration-300" />
          )}
        </button>

        {/* User & Logout */}
        <div className="flex items-center gap-3 border-l pl-3 lg:pl-5 border-charcoal/15 dark:border-charcoal">
          <div className="w-8 h-8 rounded-full bg-platinum dark:bg-mineral-field border border-charcoal/15 dark:border-champagne-gold/35 text-obsidian dark:text-champagne-gold flex items-center justify-center text-xs font-bold uppercase">
            {user?.first_name ? `${user.first_name[0]}${user.last_name ? user.last_name[0] : ''}` : 'MF'}
          </div>
          <button 
            onClick={handleLogout}
            className="p-2 text-ash-muted hover:text-red-500 hover:bg-charcoal/5 dark:hover:bg-mineral-field rounded-xl transition-colors group"
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
          >
            <LogOut className="w-4 h-4 group-hover:scale-110 transition-transform" />
          </button>
        </div>
      </div>
    </header>
  );
};
