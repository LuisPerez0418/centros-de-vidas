import React, { useState, useEffect } from 'react';
import { PeriodoMensual } from '../../types/seguimiento.types';
import { AdultoMayor } from '../../types/adultoMayor.types';
import { AreaAtencion } from '../../types/administracion.types';
import { asignarPlanAtencion } from '../../services/seguimiento.service';
import {
  X,
  ClipboardCheck,
  AlertCircle,
  Loader2,
  Sparkles,
  CheckSquare,
} from 'lucide-react';
import axios from 'axios';

interface AsignarPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  periodo: PeriodoMensual | null;
  adultos: AdultoMayor[];
  areasActivas: AreaAtencion[];
  adultoInicialId?: string | null;
}

export const AsignarPlanModal: React.FC<AsignarPlanModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  periodo,
  adultos,
  areasActivas,
  adultoInicialId,
}) => {
  const [adultoMayorId, setAdultoMayorId] = useState('');
  const [areasIds, setAreasIds] = useState<string[]>([]);
  const [observacion, setObservacion] = useState('');

  const [cargando, setCargando] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setAdultoMayorId(adultoInicialId || (adultos.length > 0 ? adultos[0].id : ''));
      // Preseleccionar áreas obligatorias por defecto para agilizar la operación
      const obligatorias = areasActivas
        .filter((a) => a.obligatoria_por_defecto)
        .map((a) => a.id);
      setAreasIds(obligatorias.length > 0 ? obligatorias : areasActivas.map((a) => a.id));
      setObservacion('');
      setErrorServidor(null);
    }
  }, [isOpen, adultoInicialId, adultos, areasActivas]);

  if (!isOpen || !periodo) return null;

  const toggleArea = (areaId: string) => {
    setAreasIds((prev) =>
      prev.includes(areaId) ? prev.filter((id) => id !== areaId) : [...prev, areaId]
    );
  };

  const seleccionarObligatorias = () => {
    setAreasIds(areasActivas.filter((a) => a.obligatoria_por_defecto).map((a) => a.id));
  };

  const seleccionarTodas = () => {
    setAreasIds(areasActivas.map((a) => a.id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorServidor(null);

    if (!adultoMayorId) {
      setErrorServidor('Debe seleccionar un adulto mayor activo.');
      return;
    }

    if (areasIds.length === 0) {
      setErrorServidor('Seleccione al menos un área de atención obligatoria.');
      return;
    }

    try {
      setCargando(true);
      await asignarPlanAtencion({
        adulto_mayor_id: adultoMayorId,
        periodo_mensual_id: periodo.id,
        areas_ids: areasIds,
        observacion: observacion.trim() || undefined,
      });
      onSuccess();
      onClose();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response) {
        setErrorServidor(
          err.response.data.message || 'No se pudo asignar el plan de atención mensual.'
        );
      } else {
        setErrorServidor('Error de comunicación con el servidor.');
      }
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Cabecera */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Asignar Plan de Atención Mensual</h2>
              <p className="text-xs text-slate-400">
                Período: {periodo.nombre || periodo.anio_mes} ({periodo.anio_mes})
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
        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Selección de Adulto Mayor */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Adulto Mayor Beneficiario (Activos) *
            </label>
            {adultos.length === 0 ? (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
                No hay adultos mayores activos registrados en el Centro de Vida. Registra al menos
                uno en el módulo de Adultos Mayores primero.
              </div>
            ) : (
              <select
                value={adultoMayorId}
                onChange={(e) => setAdultoMayorId(e.target.value)}
                required
                disabled={cargando}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
              >
                <option value="">-- Seleccione un beneficiario --</option>
                {adultos.map((adulto) => (
                  <option key={adulto.id} value={adulto.id}>
                    {adulto.nombres} {adulto.apellidos} — {adulto.tipo_documento}{' '}
                    {adulto.numero_documento}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Selección de Áreas de Atención */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <CheckSquare className="h-4 w-4 text-emerald-600" />
                Áreas Obligatorias del Mes ({areasIds.length})
              </label>
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={seleccionarObligatorias}
                  className="text-purple-700 hover:underline font-semibold"
                >
                  Solo obligatorias
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={seleccionarTodas}
                  className="text-emerald-700 hover:underline font-semibold"
                >
                  Todas ({areasActivas.length})
                </button>
              </div>
            </div>

            {areasActivas.length === 0 ? (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
                No existen áreas de atención activas configuradas.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {areasActivas.map((area) => {
                  const seleccionada = areasIds.includes(area.id);
                  return (
                    <label
                      key={area.id}
                      onClick={() => toggleArea(area.id)}
                      className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs cursor-pointer transition select-none ${
                        seleccionada
                          ? 'border-emerald-300 bg-emerald-50/70 text-slate-900 font-semibold'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={seleccionada}
                        onChange={() => {}}
                        className="mt-0.5 h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-slate-300 rounded pointer-events-none"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate">{area.nombre}</span>
                          {area.obligatoria_por_defecto && (
                            <Sparkles
                              className="h-3.5 w-3.5 text-purple-500 shrink-0"
                              aria-label="Obligatoria por defecto"
                            />
                          )}
                        </div>
                        {area.codigo && (
                          <span className="text-[10px] text-slate-400 font-mono font-normal">
                            {area.codigo}
                          </span>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Observación opcional */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Observación de Seguimiento (Opcional)
            </label>
            <textarea
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
              rows={2}
              maxLength={255}
              placeholder="Ej. Priorizar valoración nutricional por pérdida de peso reciente..."
              disabled={cargando}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          {/* Botones */}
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
              disabled={cargando || adultos.length === 0 || areasActivas.length === 0}
              className="flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition disabled:opacity-60"
            >
              {cargando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Asignando...</span>
                </>
              ) : (
                <span>Guardar Plan Mensual</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AsignarPlanModal;
