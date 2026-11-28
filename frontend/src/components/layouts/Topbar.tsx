import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { RolUsuario } from '../../types/auth.types';
import { CambiarPasswordModal } from '../auth/CambiarPasswordModal';
import { LogOut, UserCircle2, KeyRound } from 'lucide-react';

export const Topbar: React.FC = () => {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  const [modalClaveAbierto, setModalClaveAbierto] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const badgeColorByRole: Record<RolUsuario, string> = {
    SUPER_ADMIN: 'bg-purple-100 text-purple-800 border-purple-200',
    ADMIN_CENTRO: 'bg-blue-100 text-blue-800 border-blue-200',
    COORDINADOR: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    PROFESIONAL: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    AUXILIAR: 'bg-amber-100 text-amber-800 border-amber-200',
    AUDITOR: 'bg-slate-100 text-slate-700 border-slate-300',
  };

  const rolActual = (user?.rol as RolUsuario) || 'AUXILIAR';

  return (
    <>
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 z-10 shrink-0">
        <div>
          <h2 className="text-sm font-semibold text-slate-800 truncate max-w-xs sm:max-w-md">
            {user?.centroVidaNombre || 'Plataforma Operativa'}
          </h2>
          <p className="text-xs text-slate-400">
            {user?.centroVidaNit
              ? `NIT ${user.centroVidaNit} • Gestión Integral del Adulto Mayor`
              : 'Atención e Inclusión Integral al Adulto Mayor'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-slate-900 leading-tight">
                {user?.nombre || 'Usuario'}
              </p>
              <span
                className={`inline-block mt-0.5 px-2 py-0.5 text-[10px] font-semibold rounded-full border ${
                  badgeColorByRole[rolActual] || 'bg-slate-100 text-slate-800 border-slate-200'
                }`}
              >
                {rolActual.replace('_', ' ')}
              </span>
            </div>

            <div className="h-9 w-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 border border-slate-200">
              <UserCircle2 className="h-6 w-6" />
            </div>
          </div>

          <div className="h-6 w-px bg-slate-200 mx-0.5" />

          <button
            onClick={() => setModalClaveAbierto(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-emerald-700 hover:bg-emerald-50 bg-slate-100 border border-slate-200 rounded-lg transition-colors duration-150"
            title="Cambiar contraseña"
          >
            <KeyRound className="h-4 w-4" />
            <span className="hidden lg:inline">Clave</span>
          </button>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-white hover:bg-rose-600 bg-rose-50 border border-rose-200 rounded-lg transition-colors duration-150"
            title="Cerrar Sesión Segura"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden md:inline">Salir</span>
          </button>
        </div>
      </header>

      <CambiarPasswordModal
        isOpen={modalClaveAbierto}
        onClose={() => setModalClaveAbierto(false)}
      />
    </>
  );
};

export default Topbar;
