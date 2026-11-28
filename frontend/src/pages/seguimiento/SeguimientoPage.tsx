import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { PeriodoMensual, DashboardResumenMes } from '../../types/seguimiento.types';
import { AdultoMayor } from '../../types/adultoMayor.types';
import { AreaAtencion } from '../../types/administracion.types';
import {
  getPeriodos,
  cerrarPeriodo,
  getResumenPeriodoMes,
} from '../../services/seguimiento.service';
import { getAdultosMayores } from '../../services/adultosMayores.service';
import { getAreas } from '../../services/areas.service';
import { AbrirPeriodoModal } from '../../components/seguimiento/AbrirPeriodoModal';
import { AsignarPlanModal } from '../../components/seguimiento/AsignarPlanModal';
import { ProgresoAdultoModal } from '../../components/seguimiento/ProgresoAdultoModal';
import {
  CalendarCheck2,
  CalendarPlus,
  ClipboardCheck,
  Lock,
  Unlock,
  RefreshCw,
  AlertCircle,
  Users,
  CheckCircle2,
  Clock,
  BarChart3,
  Search,
  Eye,
  ShieldAlert,
  Loader2,
} from 'lucide-react';
import axios from 'axios';

export const SeguimientoPage: React.FC = () => {
  const user = useAuthStore((state) => state.user);

  // RBAC: Backend restringe apertura/cierre de períodos y asignación de planes a ADMIN_CENTRO y SUPER_ADMIN
  const puedeGestionarPeriodos = ['SUPER_ADMIN', 'ADMIN_CENTRO'].includes(user?.rol || '');

  // Estados base
  const [periodos, setPeriodos] = useState<PeriodoMensual[]>([]);
  const [periodoSeleccionadoId, setPeriodoSeleccionadoId] = useState<string>('');
  const [resumenMes, setResumenMes] = useState<DashboardResumenMes | null>(null);
  const [adultosActivos, setAdultosActivos] = useState<AdultoMayor[]>([]);
  const [areasActivas, setAreasActivas] = useState<AreaAtencion[]>([]);

  // Estados de carga y feedback
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [cargandoResumen, setCargandoResumen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);

  // Filtro de búsqueda en tabla de beneficiarios
  const [busquedaAdulto, setBusquedaAdulto] = useState('');

  // Modales
  const [modalAbrirPeriodo, setModalAbrirPeriodo] = useState(false);
  const [modalAsignarPlan, setModalAsignarPlan] = useState(false);
  const [adultoPreseleccionadoId, setAdultoPreseleccionadoId] = useState<string | null>(null);
  const [adultoParaProgreso, setAdultoParaProgreso] = useState<AdultoMayor | null>(null);

  // Confirmación de cierre de período
  const [confirmandoCierre, setConfirmandoCierre] = useState(false);
  const [cerrandoPeriodo, setCerrandoPeriodo] = useState(false);

  const periodoSeleccionado = useMemo(
    () => periodos.find((p) => p.id === periodoSeleccionadoId) || null,
    [periodos, periodoSeleccionadoId]
  );

  const mostrarExito = (texto: string) => {
    setMensajeExito(texto);
    setTimeout(() => setMensajeExito(null), 4500);
  };

  // Carga inicial paralela de períodos, adultos activos y áreas activas
  const cargarDatosBase = useCallback(async (mantenerSeleccionId?: string) => {
    try {
      setCargandoInicial(true);
      setError(null);
      const [listaPeriodos, listaAdultos, listaAreas] = await Promise.all([
        getPeriodos(),
        getAdultosMayores(false),
        getAreas(false),
      ]);

      setPeriodos(listaPeriodos);
      setAdultosActivos(listaAdultos);
      setAreasActivas(listaAreas);

      if (mantenerSeleccionId && listaPeriodos.some((p) => p.id === mantenerSeleccionId)) {
        setPeriodoSeleccionadoId(mantenerSeleccionId);
      } else if (listaPeriodos.length > 0) {
        // Priorizar el período ABIERTO más reciente, si no existe tomar el más reciente
        const abierto = listaPeriodos.find((p) => p.estado === 'ABIERTO');
        setPeriodoSeleccionadoId(abierto ? abierto.id : listaPeriodos[0].id);
      } else {
        setPeriodoSeleccionadoId('');
        setResumenMes(null);
      }
    } catch (err) {
      console.error('Error al cargar módulo de seguimiento:', err);
      setError('No se pudo cargar la información del módulo de seguimiento mensual.');
    } finally {
      setCargandoInicial(false);
    }
  }, []);

  // Carga el resumen de métricas del período seleccionado
  const cargarResumenPeriodo = useCallback(async (periodoId: string) => {
    if (!periodoId) {
      setResumenMes(null);
      return;
    }
    try {
      setCargandoResumen(true);
      const resumen = await getResumenPeriodoMes(periodoId);
      setResumenMes(resumen);
    } catch (err) {
      console.error('Error al cargar resumen del período:', err);
      setError('No se pudieron consultar las métricas del período seleccionado.');
    } finally {
      setCargandoResumen(false);
    }
  }, []);

  useEffect(() => {
    cargarDatosBase();
  }, [cargarDatosBase]);

  useEffect(() => {
    if (periodoSeleccionadoId) {
      cargarResumenPeriodo(periodoSeleccionadoId);
    }
  }, [periodoSeleccionadoId, cargarResumenPeriodo]);

  const adultosFiltrados = useMemo(() => {
    const termino = busquedaAdulto.toLowerCase().trim();
    if (!termino) return adultosActivos;
    return adultosActivos.filter((a) => {
      const nombre = `${a.nombres} ${a.apellidos}`.toLowerCase();
      return (
        nombre.includes(termino) ||
        a.numero_documento.toLowerCase().includes(termino) ||
        (a.eps && a.eps.toLowerCase().includes(termino))
      );
    });
  }, [adultosActivos, busquedaAdulto]);

  const handlePeriodoCreado = async (nuevoPeriodo: PeriodoMensual) => {
    await cargarDatosBase(nuevoPeriodo.id);
    mostrarExito(
      `Período ${nuevoPeriodo.nombre || nuevoPeriodo.anio_mes} abierto exitosamente.`
    );
  };

  const handlePlanAsignado = async () => {
    if (periodoSeleccionadoId) {
      await cargarResumenPeriodo(periodoSeleccionadoId);
    }
    mostrarExito('Plan de atención mensual asignado y actualizado correctamente.');
  };

  const handleAbrirModalAsignarPlan = (adultoId: string | null = null) => {
    setAdultoPreseleccionadoId(adultoId);
    setModalAsignarPlan(true);
  };

  const handleConfirmarCierrePeriodo = async () => {
    if (!periodoSeleccionado) return;
    try {
      setCerrandoPeriodo(true);
      setError(null);
      const cerrado = await cerrarPeriodo(periodoSeleccionado.id);
      setConfirmandoCierre(false);
      await cargarDatosBase(cerrado.id);
      await cargarResumenPeriodo(cerrado.id);
      mostrarExito(`El período ${cerrado.anio_mes} ha sido CERRADO definitivamente.`);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response) {
        setError(err.response.data.message || 'No se pudo cerrar el período mensual.');
      } else {
        setError('Error de conexión al intentar cerrar el período.');
      }
      setConfirmandoCierre(false);
    } finally {
      setCerrandoPeriodo(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Encabezado */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-xl">
            <CalendarCheck2 className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Seguimiento Mensual y Planes de Atención
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Gestión de ciclos mensuales, matriz de obligatoriedad por área y cumplimiento clínico
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => cargarDatosBase(periodoSeleccionadoId)}
            disabled={cargandoInicial || cargandoResumen}
            title="Actualizar información"
            className="p-2.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
          >
            <RefreshCw
              className={`h-4 w-4 ${cargandoInicial || cargandoResumen ? 'animate-spin' : ''}`}
            />
          </button>

          {puedeGestionarPeriodos && (
            <button
              onClick={() => setModalAbrirPeriodo(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl shadow-sm transition"
            >
              <CalendarPlus className="h-4 w-4" />
              <span>Abrir Período</span>
            </button>
          )}

          {puedeGestionarPeriodos &&
            periodoSeleccionado &&
            periodoSeleccionado.estado === 'ABIERTO' && (
              <button
                onClick={() => handleAbrirModalAsignarPlan(null)}
                className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-sm transition"
              >
                <ClipboardCheck className="h-4 w-4" />
                <span>Asignar Plan Mensual</span>
              </button>
            )}
        </div>
      </div>

      {/* Alertas de Feedback */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-rose-700 text-xs">
          <AlertCircle className="h-5 w-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {mensajeExito && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3 text-emerald-800 text-xs font-medium">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <span>{mensajeExito}</span>
        </div>
      )}

      {/* 2. Selector de Período y Estado Operativo */}
      {cargandoInicial ? (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 flex items-center justify-center gap-3 text-slate-500 text-xs">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
          <span>Cargando períodos mensuales y censo operativo...</span>
        </div>
      ) : periodos.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-4 shadow-sm">
          <div className="p-4 bg-emerald-50 text-emerald-600 rounded-full w-fit mx-auto">
            <CalendarCheck2 className="h-10 w-10" />
          </div>
          <div className="max-w-md mx-auto">
            <h2 className="text-lg font-bold text-slate-900">
              No hay períodos mensuales abiertos todavía
            </h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Para comenzar a asignar planes de atención obligatorios y llevar control mensual de
              valoraciones, primero abre el período del mes en curso (ej. Noviembre 2026).
            </p>
          </div>
          {puedeGestionarPeriodos && (
            <button
              onClick={() => setModalAbrirPeriodo(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-sm transition"
            >
              <CalendarPlus className="h-4 w-4" />
              <span>Abrir Primer Período Mensual</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Barra de Control del Período Activo */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                Período Seleccionado:
              </label>
              <select
                value={periodoSeleccionadoId}
                onChange={(e) => setPeriodoSeleccionadoId(e.target.value)}
                className="px-3.5 py-2 text-xs font-semibold border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white text-slate-900 min-w-[220px]"
              >
                {periodos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre || `Período ${p.anio_mes}`} ({p.anio_mes}) — {p.estado}
                  </option>
                ))}
              </select>

              {periodoSeleccionado && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold rounded-full border ${
                    periodoSeleccionado.estado === 'ABIERTO'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-300'
                  }`}
                >
                  {periodoSeleccionado.estado === 'ABIERTO' ? (
                    <Unlock className="h-3.5 w-3.5" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                  {periodoSeleccionado.estado}
                </span>
              )}
            </div>

            {periodoSeleccionado && (
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span>
                  Apertura:{' '}
                  <strong className="text-slate-700">
                    {new Date(periodoSeleccionado.fecha_apertura).toLocaleDateString('es-CO')}
                  </strong>
                </span>
                {periodoSeleccionado.fecha_cierre && (
                  <span>
                    • Cierre:{' '}
                    <strong className="text-slate-700">
                      {new Date(periodoSeleccionado.fecha_cierre).toLocaleDateString('es-CO')}
                    </strong>
                  </span>
                )}

                {puedeGestionarPeriodos && periodoSeleccionado.estado === 'ABIERTO' && (
                  <button
                    onClick={() => setConfirmandoCierre(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-600 hover:text-white border border-rose-200 rounded-lg transition"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Cerrar Período</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 3. Tarjetas de Métricas del Período */}
          {resumenMes && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">
                    Cobertura de Planes
                  </p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {resumenMes.adultos_mayores.con_plan_en_periodo}{' '}
                    <span className="text-sm font-normal text-slate-400">
                      / {resumenMes.adultos_mayores.total_activos_centro}
                    </span>
                  </p>
                  <span className="text-[11px] text-slate-500">Adultos mayores con plan</span>
                </div>
                <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                  <Users className="h-6 w-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div className="flex-1 pr-3">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">
                    Cumplimiento Global
                  </p>
                  <p className="text-2xl font-bold text-emerald-700 mt-1">
                    {resumenMes.cumplimiento_planes.porcentaje_completitud_global}%
                  </p>
                  <div className="w-full bg-slate-100 rounded-full h-1.5 mt-1.5 overflow-hidden">
                    <div
                      className="bg-emerald-600 h-1.5 rounded-full transition-all"
                      style={{
                        width: `${resumenMes.cumplimiento_planes.porcentaje_completitud_global}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">
                    Planes Pendientes
                  </p>
                  <p className="text-2xl font-bold text-rose-600 mt-1">
                    {resumenMes.cumplimiento_planes.planes_pendientes}
                  </p>
                  <span className="text-[11px] text-slate-500">
                    De {resumenMes.cumplimiento_planes.total_planes_asignados} asignados
                  </span>
                </div>
                <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
                  <Clock className="h-6 w-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">
                    Valoraciones del Mes
                  </p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {resumenMes.valoraciones.finalizadas}
                  </p>
                  <span className="text-[11px] text-amber-600 font-medium">
                    {resumenMes.valoraciones.en_borrador} en borrador
                  </span>
                </div>
                <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                  <BarChart3 className="h-6 w-6" />
                </div>
              </div>
            </div>
          )}

          {/* 4. Cumplimiento por Área de Atención */}
          {resumenMes && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-emerald-600" />
                  <h2 className="text-sm font-bold text-slate-900">
                    Avance por Área de Atención (Prioridad de Pendientes)
                  </h2>
                </div>
                <span className="text-[11px] text-slate-400">
                  Ordenado de mayor a menor carga pendiente
                </span>
              </div>

              {resumenMes.areas_con_mas_pendientes.length === 0 ? (
                <div className="p-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                  Aún no hay planes de atención asignados en este período. Utiliza el botón{' '}
                  <strong>"Asignar Plan Mensual"</strong> para programar las áreas obligatorias de
                  los beneficiarios.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {resumenMes.areas_con_mas_pendientes.map((area) => (
                    <div
                      key={area.area_atencion_id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-slate-900">
                          {area.area_nombre}
                        </span>
                        <span className="text-xs font-extrabold text-emerald-700">
                          {area.porcentaje_avance}%
                        </span>
                      </div>

                      <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-emerald-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${area.porcentaje_avance}%` }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-600 gap-2">
                        <span>
                          Finalizadas: <strong className="text-emerald-700">{area.finalizadas}</strong>{' '}
                          / {area.total_asignadas}
                        </span>
                        <div className="flex items-center gap-2">
                          {area.en_borrador > 0 && (
                            <span className="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-semibold">
                              {area.en_borrador} borrador
                            </span>
                          )}
                          <span
                            className={`px-1.5 py-0.5 rounded font-semibold ${
                              area.pendientes_por_finalizar > 0
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {area.pendientes_por_finalizar} pendientes
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. Tabla de Seguimiento por Beneficiario */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Seguimiento Individual por Adulto Mayor ({adultosFiltrados.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Consulta el porcentaje de cumplimiento o asigna áreas obligatorias para{' '}
                  {periodoSeleccionado?.nombre || periodoSeleccionado?.anio_mes}
                </p>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={busquedaAdulto}
                  onChange={(e) => setBusquedaAdulto(e.target.value)}
                  placeholder="Buscar por documento o nombre..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Documento</th>
                    <th className="py-3 px-4">Beneficiario</th>
                    <th className="py-3 px-4">EPS</th>
                    <th className="py-3 px-4 text-right">Acciones del Período</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {adultosFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-slate-500">
                        {busquedaAdulto
                          ? 'No hay adultos mayores que coincidan con la búsqueda.'
                          : 'No hay adultos mayores activos registrados en el Centro de Vida.'}
                      </td>
                    </tr>
                  ) : (
                    adultosFiltrados.map((adulto) => (
                      <tr key={adulto.id} className="hover:bg-slate-50/70 transition">
                        <td className="py-3.5 px-4 font-mono font-semibold text-slate-900">
                          <span className="inline-block px-1.5 py-0.5 text-[10px] bg-slate-100 border border-slate-200 rounded text-slate-600 mr-1.5">
                            {adulto.tipo_documento}
                          </span>
                          {adulto.numero_documento}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-900">
                          {adulto.nombres} {adulto.apellidos}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {adulto.eps || <span className="text-slate-400 italic">Sin EPS</span>}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => setAdultoParaProgreso(adulto)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Ver Progreso</span>
                            </button>

                            {puedeGestionarPeriodos &&
                              periodoSeleccionado?.estado === 'ABIERTO' && (
                                <button
                                  onClick={() => handleAbrirModalAsignarPlan(adulto.id)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition"
                                >
                                  <ClipboardCheck className="h-3.5 w-3.5" />
                                  <span>Asignar Plan</span>
                                </button>
                              )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modales */}
      <AbrirPeriodoModal
        isOpen={modalAbrirPeriodo}
        onClose={() => setModalAbrirPeriodo(false)}
        onSuccess={handlePeriodoCreado}
      />

      <AsignarPlanModal
        isOpen={modalAsignarPlan}
        onClose={() => setModalAsignarPlan(false)}
        onSuccess={handlePlanAsignado}
        periodo={periodoSeleccionado}
        adultos={adultosActivos}
        areasActivas={areasActivas}
        adultoInicialId={adultoPreseleccionadoId}
      />

      <ProgresoAdultoModal
        isOpen={Boolean(adultoParaProgreso)}
        onClose={() => setAdultoParaProgreso(null)}
        adulto={adultoParaProgreso}
        periodo={periodoSeleccionado}
        puedeGestionar={puedeGestionarPeriodos}
        onAbrirAsignarPlan={(adultoId) => handleAbrirModalAsignarPlan(adultoId)}
      />

      {/* Diálogo Defensivo de Confirmación para Cierre de Período */}
      {confirmandoCierre && periodoSeleccionado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-rose-100 text-rose-600 rounded-full">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  ¿Cerrar Período {periodoSeleccionado.anio_mes}?
                </h3>
                <p className="text-xs text-slate-500">Acción irreversible registrada en auditoría</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Al cerrar el período{' '}
              <strong>{periodoSeleccionado.nombre || periodoSeleccionado.anio_mes}</strong>, se
              bloqueará la asignación de nuevos planes y ningún profesional podrá crear o finalizar
              valoraciones en este ciclo mensual.
            </p>

            {resumenMes && resumenMes.cumplimiento_planes.planes_pendientes > 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
                ⚠️ Atención: Aún existen{' '}
                <strong>{resumenMes.cumplimiento_planes.planes_pendientes}</strong> planes
                pendientes sin finalizar en este período.
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmandoCierre(false)}
                disabled={cerrandoPeriodo}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarCierrePeriodo}
                disabled={cerrandoPeriodo}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm transition disabled:opacity-60"
              >
                {cerrandoPeriodo ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Cerrando...</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    <span>Confirmar Cierre Definitivo</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SeguimientoPage;
