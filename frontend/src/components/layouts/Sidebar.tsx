import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuthStore, RolUsuario } from '../../store/useAuthStore';
import { NAVIGATION_ITEMS, tieneAccesoModulo } from '../../config/navigation';
import { HeartHandshake } from 'lucide-react';

export const Sidebar: React.FC = () => {
  const user = useAuthStore((state) => state.user);
  const userRole = user?.rol as RolUsuario;

  const menusVisibles = NAVIGATION_ITEMS.filter((item) =>
    tieneAccesoModulo(userRole, item.rolesPermitidos)
  );

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col h-full shrink-0">
      <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-3">
        <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
          <HeartHandshake className="h-6 w-6" />
        </div>
        <div>
          <h1 className="font-bold text-white text-base tracking-tight leading-none">
            Centros de Vida
          </h1>
          <span className="text-[10px] text-emerald-400 font-medium uppercase tracking-wider">
            SaaS Colombia
          </span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Módulos del Sistema
        </div>

        {menusVisibles.map((item) => {
          const Icon = item.icono;
          return (
            <NavLink
              key={item.ruta}
              to={item.ruta}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-950/20'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`
              }
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="truncate">{item.nombre}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800/80 bg-slate-950/30">
        <p className="text-[11px] text-emerald-400/90 font-medium">Sede Activa (Tenant)</p>
        <p
          className="text-xs text-slate-200 font-semibold truncate mt-0.5"
          title={user?.centroVidaNombre || 'Centro de Vida'}
        >
          {user?.centroVidaNombre || 'Centro de Vida'}
        </p>
        {user?.centroVidaNit && (
          <p className="text-[10px] text-slate-400 font-mono truncate mt-0.5">
            NIT: {user.centroVidaNit}
          </p>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
