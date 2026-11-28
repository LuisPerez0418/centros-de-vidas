import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { X, KeyRound, AlertCircle, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import axios from 'axios';

interface CambiarPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CambiarPasswordModal: React.FC<CambiarPasswordModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [passwordActual, setPasswordActual] = useState('');
  const [passwordNueva, setPasswordNueva] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');

  const [cargando, setCargando] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [exito, setExito] = useState(false);

  // Regla de seguridad: limpiar siempre todos los campos sensibles al abrir o cerrar
  const limpiarCampos = () => {
    setPasswordActual('');
    setPasswordNueva('');
    setConfirmarPassword('');
    setErrorServidor(null);
    setExito(false);
  };

  useEffect(() => {
    limpiarCampos();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCerrar = () => {
    limpiarCampos();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorServidor(null);

    if (passwordNueva.trim().length < 8) {
      setErrorServidor('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }

    if (passwordNueva !== confirmarPassword) {
      setErrorServidor('La nueva contraseña y su confirmación no coinciden.');
      return;
    }

    if (passwordActual === passwordNueva) {
      setErrorServidor('La nueva contraseña debe ser diferente a la contraseña actual.');
      return;
    }

    try {
      setCargando(true);
      await api.patch('/auth/cambiar-password', {
        password_actual: passwordActual,
        password_nueva: passwordNueva,
      });

      // Limpiar inmediatamente valores sensibles en memoria tras completar
      setPasswordActual('');
      setPasswordNueva('');
      setConfirmarPassword('');
      setExito(true);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response) {
        setErrorServidor(
          err.response.data.message || 'No se pudo actualizar la contraseña. Verifique su clave actual.'
        );
      } else {
        setErrorServidor('Error de comunicación con el servidor.');
      }
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Cabecera */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Cambiar Contraseña</h2>
              <p className="text-xs text-slate-400">
                Actualiza tu clave personal de acceso de forma segura
              </p>
            </div>
          </div>
          <button
            onClick={handleCerrar}
            disabled={cargando}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {exito ? (
          <div className="p-8 text-center space-y-4">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-full w-fit mx-auto border border-emerald-200">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                ¡Contraseña actualizada exitosamente!
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Tu nueva contraseña ya está activa y el evento quedó registrado en la auditoría de
                seguridad.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCerrar}
              className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition"
            >
              Entendido
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {errorServidor && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-rose-800 text-xs">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{errorServidor}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contraseña Actual *
              </label>
              <input
                type="password"
                value={passwordActual}
                onChange={(e) => setPasswordActual(e.target.value)}
                placeholder="Ingresa tu contraseña actual"
                required
                autoComplete="current-password"
                disabled={cargando}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nueva Contraseña (mínimo 8 caracteres) *
              </label>
              <input
                type="password"
                value={passwordNueva}
                onChange={(e) => setPasswordNueva(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                required
                minLength={8}
                autoComplete="new-password"
                disabled={cargando}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Confirmar Nueva Contraseña *
              </label>
              <input
                type="password"
                value={confirmarPassword}
                onChange={(e) => setConfirmarPassword(e.target.value)}
                placeholder="Repite la nueva contraseña"
                required
                minLength={8}
                autoComplete="new-password"
                disabled={cargando}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2 text-[11px] text-slate-600">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Por seguridad, utiliza una combinación de letras, números y símbolos. Tu clave
                viaja cifrada y se almacena con hash seguro.
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={handleCerrar}
                disabled={cargando}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={cargando}
                className="flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition disabled:opacity-60"
              >
                {cargando ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Actualizando...</span>
                  </>
                ) : (
                  <span>Actualizar Contraseña</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default CambiarPasswordModal;
