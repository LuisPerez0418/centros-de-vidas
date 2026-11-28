import React, { useState, useEffect } from 'react';
import { PeriodoMensual } from '../../types/seguimiento.types';
import { abrirPeriodo } from '../../services/seguimiento.service';
import { X, CalendarPlus, AlertCircle, Loader2, Info } from 'lucide-react';
import axios from 'axios';

interface AbrirPeriodoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (periodo: PeriodoMensual) => void;
}

const MESES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const formatearNombrePeriodo = (anioMes: string): string => {
  const partes = anioMes.split('-');
  if (partes.length !== 2) return '';
  const anio = partes[0];
  const mesIdx = Number(partes[1]) - 1;
  if (mesIdx < 0 || mesIdx > 11) return '';
  return `${MESES_ES[mesIdx]} ${anio}`;
};

const obtenerAnioMesActual = (): string => {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  return `${anio}-${mes}`;
};

export const AbrirPeriodoModal: React.FC<AbrirPeriodoModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [anioMes, setAnioMes] = useState(obtenerAnioMesActual());
  const [nombre, setNombre] = useState(formatearNombrePeriodo(obtenerAnioMesActual()));
  const [cargando, setCargando] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const actual = obtenerAnioMesActual();
      setAnioMes(actual);
      setNombre(formatearNombrePeriodo(actual));
      setErrorServidor(null);
    }
  }, [isOpen]);

  const handleAnioMesChange = (valor: string) => {
    setAnioMes(valor);
    const sugerido = formatearNombrePeriodo(valor);
    if (sugerido) {
      setNombre(sugerido);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorServidor(null);

    const valorLimpio = anioMes.trim();
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(valorLimpio)) {
      setErrorServidor('Seleccione un mes y año válidos en formato YYYY-MM (ejemplo: 2026-11).');
      return;
    }

    try {
      setCargando(true);
      const nuevoPeriodo = await abrirPeriodo({
        anio_mes: valorLimpio,
        nombre: nombre.trim() || formatearNombrePeriodo(valorLimpio),
      });
      onSuccess(nuevoPeriodo);
      onClose();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response) {
        if (err.response.status === 409) {
          setErrorServidor(
            err.response.data.message ||
              `El período ${valorLimpio} ya existe en este Centro de Vida.`
          );
        } else {
          setErrorServidor(
            err.response.data.message || 'No se pudo abrir el período mensual.'
          );
        }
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
              <CalendarPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Abrir Período Mensual</h2>
              <p className="text-xs text-slate-400">
                Habilita un nuevo ciclo operativo de seguimiento clínico
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={cargando}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Alerta de Error */}
        {errorServidor && (
          <div className="m-6 mb-0 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-rose-800 text-xs">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorServidor}</span>
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mes y Año del Ciclo (YYYY-MM) *
            </label>
            <input
              type="month"
              value={anioMes}
              onChange={(e) => handleAnioMesChange(e.target.value)}
              required
              disabled={cargando}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nombre Descriptivo del Período
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Noviembre 2026"
              disabled={cargando}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl flex items-start gap-2.5 text-xs text-blue-800">
            <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Al abrir el período, quedará en estado <strong>ABIERTO</strong> y se registrará en
              la auditoría del Centro. Podrás asignar planes obligatorios y recibir valoraciones
              hasta que decidas cerrarlo.
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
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
                  <span>Abriendo...</span>
                </>
              ) : (
                <span>Abrir Período</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AbrirPeriodoModal;
