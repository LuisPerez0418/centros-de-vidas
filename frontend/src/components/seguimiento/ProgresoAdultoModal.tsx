import React, { useState, useEffect } from 'react';
import { PeriodoMensual, ResumenProgresoMes, EstadoAreaMes } from '../../types/seguimiento.types';
import { AdultoMayor } from '../../types/adultoMayor.types';
import { getProgresoAdultoMes } from '../../services/seguimiento.service';
import {
  X,
  Activity,
  CheckCircle2,
  Clock,
  CircleDashed,
  AlertCircle,
  Loader2,
  PlusCircle,
  UserCheck,
} from 'lucide-react';

interface ProgresoAdultoModalProps {
  isOpen: boolean;
  onClose: () => void;
  adulto: AdultoMayor | null;
  periodo: PeriodoMensual | null;
  puedeGestionar: boolean;
  onAbrirAsignarPlan: (adultoId: string) => void;
}

export const ProgresoAdultoModal: React.FC<ProgresoAdultoModalProps> = ({
  isOpen,
  onClose,
  adulto,
  periodo,
  puedeGestionar,
  onAbrirAsignarPlan,
}) => {
  const [progreso, setProgreso] = useState<ResumenProgresoMes | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const cargarProgreso = async () => {
      if (!isOpen || !adulto || !periodo) return;
      try {
        setCargando(true);
        setError(null);
        const data = await getProgresoAdultoMes(adulto.id, periodo.id);
        setProgreso(data);
      } catch (err) {
        console.error('Error al consultar progreso del adulto mayor:', err);
        setError('No se pudo consultar el progreso mensual de este beneficiario.');
      } finally {
        setCargando(false);
      }
    };

    cargarProgreso();
  }, [isOpen, adulto, periodo]);

  if (!isOpen || !adulto || !periodo) return null;

  const badgeEstadoArea: Record<
    EstadoAreaMes,
    { label: string; style: string; icon: React.ReactNode }
  > = {
    FINALIZADA: {
      label: 'FINALIZADA',
      style: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />,
    },
    BORRADOR: {
      label: 'EN BORRADOR',
      style: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: <Clock className="h-3.5 w-3.5 text-amber-600" />,
    },
    PENDIENTE: {
      label: 'PENDIENTE',
      style: 'bg-rose-50 text-rose-700 border-rose-200',
      icon: <CircleDashed className="h-3.5 w-3.5 text-rose-500" />,
    },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Cabecera */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {adulto.nombres} {adulto.apellidos}
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                {adulto.tipo_documento} {adulto.numero_documento} • Ciclo{' '}
                {periodo.nombre || periodo.anio_mes}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {cargando ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500 text-xs">
              <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
              <span>Consultando cumplimiento del período...</span>
            </div>
          ) : error ? (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-rose-700 text-xs">
              <AlertCircle className="h-5 w-5 text-rose-500 shrink-0" />
              <span>{error}</span>
            </div>
          ) : progreso ? (
            <>
              {/* Barra de Progreso Global */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Avance de Cumplimiento Mensual
                  </span>
                  <span className="text-lg font-extrabold text-emerald-700">
                    {progreso.metricas.porcentaje_completitud}%
                  </span>
                </div>

                <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-emerald-600 h-3 rounded-full transition-all duration-300"
                    style={{ width: `${progreso.metricas.porcentaje_completitud}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                  <div className="bg-white border border-slate-200 rounded-lg p-2">
                    <span className="block text-base font-bold text-emerald-700">
                      {progreso.metricas.areas_finalizadas}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500 uppercase">
                      Finalizadas
                    </span>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-2">
                    <span className="block text-base font-bold text-amber-600">
                      {progreso.metricas.areas_en_borrador}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500 uppercase">
                      En Borrador
                    </span>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-2">
                    <span className="block text-base font-bold text-rose-600">
                      {progreso.metricas.areas_pendientes}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500 uppercase">
                      Pendientes
                    </span>
                  </div>
                </div>
              </div>

              {/* Detalle por Área */}
              {progreso.detalle_areas.length === 0 ? (
                <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-300 space-y-3">
                  <p className="text-sm font-semibold text-slate-700">
                    Sin Plan de Atención asignado en este período
                  </p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Este beneficiario aún no tiene áreas obligatorias programadas para{' '}
                    {periodo.nombre || periodo.anio_mes}.
                  </p>
                  {puedeGestionar && periodo.estado === 'ABIERTO' && (
                    <button
                      onClick={() => {
                        onClose();
                        onAbrirAsignarPlan(adulto.id);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition"
                    >
                      <PlusCircle className="h-4 w-4" />
                      <span>Asignar Plan Ahora</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                      Áreas Programadas ({progreso.detalle_areas.length})
                    </h3>
                    {puedeGestionar && periodo.estado === 'ABIERTO' && (
                      <button
                        onClick={() => {
                          onClose();
                          onAbrirAsignarPlan(adulto.id);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        <span>Agregar más áreas</span>
                      </button>
                    )}
                  </div>

                  {progreso.detalle_areas.map((item) => {
                    const badge = badgeEstadoArea[item.estado];
                    return (
                      <div
                        key={item.plan_atencion_id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900">
                              {item.area_nombre}
                            </span>
                            {item.es_obligatoria && (
                              <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200">
                                Obligatoria
                              </span>
                            )}
                          </div>
                          {item.profesional_nombre ? (
                            <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-1">
                              <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                              <span>Valorado por: {item.profesional_nombre}</span>
                              {item.fecha_actualizacion && (
                                <span className="text-slate-400">
                                  •{' '}
                                  {new Date(item.fecha_actualizacion).toLocaleDateString('es-CO')}
                                </span>
                              )}
                            </div>
                          ) : (
                            <p className="text-[11px] text-slate-400 italic mt-0.5">
                              Sin valoración registrada aún en este ciclo
                            </p>
                          )}
                        </div>

                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold rounded-full border self-start sm:self-center ${badge.style}`}
                        >
                          {badge.icon}
                          {badge.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProgresoAdultoModal;
