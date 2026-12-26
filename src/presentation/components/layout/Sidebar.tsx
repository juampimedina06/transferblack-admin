import React from 'react';
import { NavLink, matchPath, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  MapPin,
  Map as MapIcon,
  CalendarClock,
  Repeat,
  Users,
  Wallet,
  Building,
  Settings,

  UserCircle,
  Car,
  ArrowLeftRight,
  Landmark,
  Store,
  Tag,
  Ticket,
  Undo2,
  ShieldCheck,
  Flag,
  X,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';
import transferLogo from '../../../assets/img/logo_transferblack_sinfodo.png';
import { useAuthStore } from '../../auth/store/useAuthStore';
import { useUIStore } from '../../store/useUIStore';
import { useDrivers } from '../../drivers/hooks/useDrivers';
import { usePayouts } from '../../payouts/hooks/usePayouts';
import { useScheduledTripAlerts } from '../../scheduledTrips/hooks/useScheduledTripAlerts';
import { useGenderVerificationQueue } from '../../genderVerification/hooks/useGenderVerificationQueue';
import { useRefundClaims } from '../../refundClaims/hooks/useRefundClaims';
import { useVehicleChangeRequests } from '../../vehicleChanges/hooks/useVehicleChanges';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavItemProps {
  to: string;
  icon: React.ElementType;
  label: string;
  disabled?: boolean;
  badge?: number | string;
  isCollapsed?: boolean;
  /**
   * Subrutas que tienen su propio item en el menu: estando en ellas, este item
   * no se marca (por defecto NavLink marca toda ruta que empiece con `to`).
   */
  excludePaths?: string[];
}

const NavItem = ({ to, icon: Icon, label, disabled = false, badge, isCollapsed = false, excludePaths }: NavItemProps) => {
  const { pathname } = useLocation();
  const isExcluded = excludePaths?.some((path) => matchPath({ path, end: false }, pathname) !== null) ?? false;
  return (
    <NavLink
      to={to}
      aria-current={isExcluded ? false : 'page'}
      title={isCollapsed ? label : undefined}
      onClick={(e) => {
        if (disabled) e.preventDefault();
      }}
      className={({ isActive: matchesPath }) => {
        const isActive = matchesPath && !isExcluded;
        return twMerge(
        clsx(
          "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 relative group border",
          isCollapsed ? "justify-center px-2" : "justify-start",
          disabled
            ? "opacity-50 cursor-not-allowed text-ash-muted border-transparent"
            : isActive
              ? "tb-mineral-surface border-champagne-gold/35 text-champagne-gold font-semibold"
              : "border-transparent text-ash hover:text-platinum hover:bg-mineral-field/70"
        )
      );
      }}
    >
      <div className="relative flex items-center justify-center">
        <Icon className="w-5 h-5 flex-shrink-0" />
        {isCollapsed && badge && (
          <span className="absolute -top-1.5 -right-1.5 w-2 h-2 rounded-full bg-champagne-gold" />
        )}
      </div>

      {!isCollapsed && (
        <>
          <span className="truncate">{label}</span>
          {badge && (
            <span className="ml-auto text-xs font-semibold px-2 py-0.5 rounded-full bg-champagne-gold/20 text-champagne-gold border border-champagne-gold/30">
              {badge}
            </span>
          )}
          {disabled && !badge && (
            <span className="ml-auto text-[10px] uppercase tracking-wider text-gray-500">
              Próximamente
            </span>
          )}
        </>
      )}
    </NavLink>
  );
};

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const user = useAuthStore((state) => state.user);
  const { isSidebarCollapsed, toggleSidebarCollapsed } = useUIStore();

  const fullName = user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : 'Micaela Ferreyra';
  const initials = user?.first_name ? `${user.first_name[0]}${user.last_name ? user.last_name[0] : ''}` : 'MF';

  const { data: driversData } = useDrivers({ page: 1, limit: 1, status: 'pending' });
  const pendingCount = driversData?.pendingCount || 0;

  const { data: genderQueue } = useGenderVerificationQueue(1);
  const pendingGenderCount = genderQueue?.total || 0;

  const { data: payoutsData } = usePayouts({ page: 1, limit: 1, status: 'requested' });
  const pendingPayoutsCount = payoutsData?.pagination?.total || 0;

  const { data: scheduledTripAlerts } = useScheduledTripAlerts();
  const scheduledTripAlertsCount = scheduledTripAlerts?.length || 0;

  const { data: refundClaimsData } = useRefundClaims({ status: 'pending', page: 1, limit: 1 });
  const pendingRefundClaimsCount = refundClaimsData?.pagination?.total || 0;

  const { data: vehicleChangesData } = useVehicleChangeRequests({ status: 'pending', page: 1, limit: 1 });
  const pendingVehicleChangesCount = vehicleChangesData?.pagination?.totalCount || 0;

  return (
    <>
      {/* Overlay mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside className={twMerge(
        clsx(
          "fixed lg:static inset-y-0 left-0 z-50 bg-obsidian text-platinum flex flex-col border-r border-charcoal transform transition-all duration-300 ease-in-out select-none",
          isSidebarCollapsed ? "lg:w-[72px]" : "lg:w-64",
          "w-64",
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )
      )}>
        {/* Logo area */}
        <div className={twMerge(
          clsx(
            "h-16 flex items-center border-b border-charcoal transition-all duration-300 px-4",
            isSidebarCollapsed ? "justify-center" : "justify-between"
          )
        )}>
          <div className="flex items-center gap-2.5 overflow-hidden">
            <img
              src={transferLogo}
              alt="Transfer Black"
              width={36}
              height={36}
              className="h-9 w-auto flex-shrink-0"
            />
            {!isSidebarCollapsed && (
              <div className="flex flex-col leading-none">
                <span className="font-display font-bold tracking-[0.14em] text-xs text-platinum whitespace-nowrap">
                  TRANSFER BLACK
                </span>
                <span className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-champagne-gold mt-1">
                  Panel Admin
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center">
            {/* Desktop collapse toggle */}
            <button
              onClick={toggleSidebarCollapsed}
              className="hidden lg:flex p-1.5 text-ash hover:text-platinum hover:bg-mineral-field rounded-lg transition-colors"
              title={isSidebarCollapsed ? "Expandir menú" : "Minimizar menú"}
              aria-label={isSidebarCollapsed ? "Expandir menú" : "Minimizar menú"}
            >
              {isSidebarCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>

            {/* Mobile close */}
            <button onClick={onClose} className="lg:hidden text-ash hover:text-platinum p-1">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto py-5 px-3 space-y-6 scrollbar-none">
          <div>
            {!isSidebarCollapsed && (
              <h3 className="px-3 text-[10.5px] font-bold text-ash-muted uppercase tracking-[0.16em] mb-2.5">
                Operación
              </h3>
            )}
            <nav className="space-y-1">
              <NavItem to="/dashboard" icon={LayoutDashboard} label="Dashboard" isCollapsed={isSidebarCollapsed} />
              <NavItem to="/mapa" icon={MapPin} label="Mapa en vivo" isCollapsed={isSidebarCollapsed} />
              <NavItem to="/viajes" icon={MapIcon} label="Viajes" isCollapsed={isSidebarCollapsed} />
              <NavItem
                to="/viajes-reservados"
                icon={CalendarClock}
                label="Viajes reservados"
                badge={scheduledTripAlertsCount > 0 ? scheduledTripAlertsCount : undefined}
                isCollapsed={isSidebarCollapsed}
              />
              <NavItem
                to="/traslados-recurrentes"
                icon={Repeat}
                label="Traslados recurrentes"
                isCollapsed={isSidebarCollapsed}
              />
              <NavItem to="/conductores" excludePaths={['/conductores/validar-genero', '/conductores/cambios-vehiculo']} icon={Users} label="Conductores" badge={pendingCount > 0 ? pendingCount : undefined} isCollapsed={isSidebarCollapsed} />
              <NavItem
                to="/conductores/cambios-vehiculo"
                icon={ArrowLeftRight}
                label="Cambios de vehículo"
                badge={pendingVehicleChangesCount > 0 ? pendingVehicleChangesCount : undefined}
                isCollapsed={isSidebarCollapsed}
              />
              <NavItem
                to="/conductores/validar-genero"
                icon={ShieldCheck}
                label="Validar género"
                badge={pendingGenderCount > 0 ? pendingGenderCount : undefined}
                isCollapsed={isSidebarCollapsed}
              />
            </nav>
          </div>

          <div>
            {!isSidebarCollapsed && (
              <h3 className="px-3 text-[10.5px] font-bold text-ash-muted uppercase tracking-[0.16em] mb-2.5">
                Administración
              </h3>
            )}
            <nav className="space-y-1">
              <NavItem to="/retiros" icon={Wallet} label="Retiros y billeteras" badge={pendingPayoutsCount > 0 ? pendingPayoutsCount : undefined} isCollapsed={isSidebarCollapsed} />
              <NavItem
                to="/reclamos-reembolso"
                icon={Undo2}
                label="Reclamos de reembolso"
                badge={pendingRefundClaimsCount > 0 ? pendingRefundClaimsCount : undefined}
                isCollapsed={isSidebarCollapsed}
              />
              <NavItem to="/empresas" icon={Building} label="Empresas" isCollapsed={isSidebarCollapsed} />
              <NavItem to="/comercios" icon={Store} label="Comercios" isCollapsed={isSidebarCollapsed} />
              <NavItem to="/promociones" icon={Tag} label="Promociones" isCollapsed={isSidebarCollapsed} />
              <NavItem to="/vouchers" icon={Ticket} label="Vouchers y métricas" isCollapsed={isSidebarCollapsed} />
              <NavItem to="/catalogo-vehiculos" icon={Car} label="Catálogo de Vehículos" isCollapsed={isSidebarCollapsed} />
              <NavItem to="/cabinas-peaje" icon={Landmark} label="Cabinas de peaje" isCollapsed={isSidebarCollapsed} />
              <NavItem to="/pasajeros" excludePaths={['/pasajeros/reportes-genero']} icon={UserCircle} label="Pasajeros" isCollapsed={isSidebarCollapsed} />
              <NavItem to="/pasajeros/reportes-genero" icon={Flag} label="Reportes de género" isCollapsed={isSidebarCollapsed} />
              <NavItem to="/configuracion" icon={Settings} label="Configuración" isCollapsed={isSidebarCollapsed} />
            </nav>
          </div>
        </div>

        {/* Profile */}
        <div className="p-3 border-t border-charcoal">
          <div className={twMerge(
            clsx(
              "flex items-center gap-3 p-2 rounded-xl tb-mineral-surface transition-colors",
              isSidebarCollapsed ? "justify-center" : "justify-start"
            )
          )}>
            <div className="w-8 h-8 rounded-full bg-mineral-field border border-champagne-gold/35 text-champagne-gold flex items-center justify-center text-xs font-bold flex-shrink-0">
              {initials}
            </div>
            {!isSidebarCollapsed && (
              <div className="overflow-hidden">
                <p className="text-sm font-semibold text-platinum truncate">{fullName}</p>
                <p className="text-[11px] text-ash truncate">Operaciones · Admin</p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
