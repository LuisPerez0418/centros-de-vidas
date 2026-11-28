import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { RolUsuario } from '../../types/auth.types';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

interface RoleGuardProps {
  allowedRoles: RolUsuario[];
}

export const RoleGuard: React.FC<RoleGuardProps> = ({ allowedRoles }) => {
  const user = useAuthStore((state) => state.user);

  if (!user || !allowedRoles.includes(user.rol)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-4">
          <div className="p-4 bg-rose-50 text-rose-600 rounded-full w-fit mx-auto border border-rose-200">
            <ShieldAlert className="h-10 w-10" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
              Error 403 — Acceso Restringido
            </span>
            <h2 className="text-xl font-bold text-slate-900 mt-1">
              No tienes permisos para acceder a este módulo
            </h2>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              Tu rol actual (<strong>{user?.rol?.replace('_', ' ') || 'Desconocido'}</strong>) no
              está autorizado para visualizar esta ruta. Contacta al administrador del Centro de
              Vida si requieres acceso.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition shadow-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Volver al Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  return <Outlet />;
};

export default RoleGuard;
