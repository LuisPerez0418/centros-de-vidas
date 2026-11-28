import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore, RolUsuario } from '../../store/useAuthStore';
import { api } from '../../services/api';
import { HeartHandshake, Lock, AlertCircle, Loader2, KeyRound, UserCheck } from 'lucide-react';
import axios from 'axios';

export const LoginPage: React.FC = () => {
  const [documento, setDocumento] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mensajeError, setMensajeError] = useState<string | null>(null);

  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const handleRealLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensajeError(null);

    const docLimpio = documento.trim();
    if (!docLimpio || !password) {
      setMensajeError('Por favor ingrese su número de documento y contraseña.');
      return;
    }

    try {
      setCargando(true);

      // Petición real al backend: POST /api/v1/auth/login
      const response = await api.post('/auth/login', {
        documento: docLimpio,
        password,
      });

      const { token, usuario } = response.data.data;

      // Inyección en Zustand y persistencia en localStorage
      setAuth(token, {
        id: usuario.id,
        nombre: usuario.nombre_completo,
        email: usuario.email,
        documento: usuario.documento,
        rol: usuario.rol as RolUsuario,
        centroVidaId: usuario.centro_vida_id,
        centroVidaNombre: usuario.centro_vida?.nombre,
        centroVidaNit: usuario.centro_vida?.nit,
        areasAsignadas: usuario.areas_asignadas,
      });

      navigate('/dashboard');
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        const errorData = error.response.data;
        setMensajeError(
          errorData.message || 'Credenciales inválidas. Por favor verifique sus datos.'
        );
      } else {
        setMensajeError(
          'No se pudo conectar con el servidor backend. Verifique que esté encendido.'
        );
      }
    } finally {
      setCargando(false);
    }
  };

  // Asistente para autocompletar credenciales del seed demo
  const handlePrellenarDemo = () => {
    setDocumento('1000000001');
    setPassword('Admin123*');
    setMensajeError(null);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8 border border-slate-100">
        <div className="flex justify-center mb-4">
          <div className="p-3 bg-emerald-500/10 rounded-2xl text-emerald-600">
            <HeartHandshake className="h-10 w-10" />
          </div>
        </div>

        <h2 className="text-2xl font-bold text-center text-slate-900 tracking-tight">
          Centros de Vida
        </h2>
        <p className="text-center text-xs text-slate-500 mb-6">
          SaaS de Gestión Integral para Adultos Mayores (Colombia)
        </p>

        {mensajeError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700 animate-fadeIn">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
            <span>{mensajeError}</span>
          </div>
        )}

        <form onSubmit={handleRealLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Documento de Identidad (Cédula)
            </label>
            <input
              type="text"
              value={documento}
              onChange={(e) => setDocumento(e.target.value)}
              placeholder="Ej. 1000000001"
              disabled={cargando}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition disabled:bg-slate-100"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Contraseña
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              disabled={cargando}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition disabled:bg-slate-100"
              required
            />
          </div>

          <button
            type="submit"
            disabled={cargando}
            className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 px-4 rounded-lg shadow-sm shadow-emerald-950/20 transition duration-150 text-sm disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {cargando ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Autenticando en PostgreSQL...</span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" />
                <span>Ingresar al Sistema</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <div className="flex items-center gap-2 text-slate-700 text-xs font-semibold mb-1">
              <KeyRound className="h-4 w-4 text-emerald-600" />
              <span>Credenciales Iniciales (Seed Real):</span>
            </div>
            <div className="text-[11px] text-slate-500 space-y-0.5">
              <p>• Documento: <span className="font-mono font-bold text-slate-700">1000000001</span></p>
              <p>• Contraseña: <span className="font-mono font-bold text-slate-700">Admin123*</span></p>
              <p>• Rol: <span className="font-semibold text-emerald-700">ADMIN_CENTRO</span> (Coordinador General)</p>
            </div>
            <button
              type="button"
              onClick={handlePrellenarDemo}
              className="mt-3 w-full flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Prellenar credenciales Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
