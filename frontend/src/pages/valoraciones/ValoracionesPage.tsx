import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { PeriodoMensual, ResumenProgresoMes } from '../../types/seguimiento.types';
import { AdultoMayor } from '../../types/adultoMayor.types';
import { AreaAtencion } from '../../types/administracion.types';
import { ValoracionClinica } from '../../types/valoracion.types';
import { getPeriodos, getProgresoAdultoMes } from '../../services/seguimiento.service';
import { getAdultosMayores } from '../../services/adultosMayores.service';
import { getAreas } from '../../services/areas.service';
import { getValoracionesPorAdultoYPeriodo } from '../../services/valoraciones.service';
import { ValoracionModal } from '../../components/valoraciones/ValoracionModal';
import {
  ClipboardList,
  RefreshCw,
  AlertCircle,
  Search,
  CheckCircle2,
  Clock,
  CircleDashed,
  Lock,
  Unlock,
  FileEdit,
  Eye,
  PlusCircle,
  Stethoscope,
  Sparkles,
  Loader2,
  User,
} from 'lucide-react';

export const ValoracionesPage: React.FC = () => {
  const user = useAuthStore((state) => state.user);

  // Áreas asignadas al profesional autenticado (SUPER_ADMIN puede operar en cualquier área)
  const esSuperAdmin = user?.rol === 'SUPER_ADMIN';
  const areasAsignadasIds = useMemo(
    () => new Set((user?.areasAsignadas || []).map((a) => a.id)),
    [user]
  );

  const puedeOperarArea = useCallback(
    (areaId: string) => esSuperAdmin || areasAsignadasIds.has(areaId),
    [esSuperAdmin, areasAsignadasIds]
  );

  // Catálogos base
  const [periodos, setPeriodos] = useState<PeriodoMensual[]>([]);
  const [adultos, setAdultos] = useState<AdultoMayor[]>([]);
  const [areas, setAreas] = useState<AreaAtencion[]>([]);

  // Selecciones activas
  const [periodoId, setPeriodoId] = useState('');
  const [adultoId, setAdultoId] = useState('');
  const [busquedaAdulto, setBusquedaAdulto] = useState('');

  // Datos clínicos del adulto + período seleccionados
  const [valoraciones, setValoraciones] = useState<ValoracionClinica[]>([]);
  const [progreso, setProgreso] = useState<ResumenProgresoMes | null>(null);

  // Estados de carga y error
  const [cargandoBase, setCargandoBase] = useState(true);
  const [cargandoClinico, setCargandoClinico] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modal de valoración
  const [areaEnModal, setAreaEnModal] = useState<AreaAtencion | null>(null);

  const periodoSeleccionado = useMemo(
    () => periodos.find((p) => p.id === periodoId) || null,
    [periodos, periodoId]
  );

  const adultoSeleccionado = useMemo(
    () => adultos.find((a) => a.id === adultoId) || null,
    [adultos, adultoId]
  );

  const adultosFiltrados = useMemo(() => {
    const q = busquedaAdulto.toLowerCase().trim();
    if (!q) return adultos;
    return adultos.filter((a) => {
      const nombre = `${a.nombres} ${a.apellidos}`.toLowerCase();
      return nombre.includes(q) || a.numero_documento.toLowerCase().includes(q);
    });
  }, [adultos, busquedaAdulto]);

  // Carga inicial de catálogos
  const cargarBase = useCallback(async () => {
    try {
      setCargandoBase(true);
      setError(null);
      const [listaPeriodos, listaAdultos, listaAreas] = await Promise.all([
        getPeriodos(),
        getAdultosMayores(false),
        getAreas(false),
      ]);

      setPeriodos(listaPeriodos);
      setAdultos(listaAdultos);
      setAreas(listaAreas);

      if (listaPeriodos.length > 0) {
        const abierto = listaPeriodos.find((p) => p.estado === 'ABIERTO');
        setPeriodoId((prev) =>
          prev && listaPeriodos.some((p) => p.id === prev)
            ? prev
            : abierto
            ? abierto.id
            : listaPeriodos[0].id
        );
      }

      if (listaAdultos.length > 0) {
        setAdultoId((prev) =>
          prev && listaAdultos.some((a) => a.id === prev) ? prev : listaAdultos[0].id
        );
      }
    } catch (err) {
      console.error('Error al cargar datos base de valoraciones:', err);
      setError('No se pudieron cargar los catálogos para el módulo de valoraciones.');
    } finally {
      setCargandoBase(false);
    }
  }, []);

  // Carga las valoraciones y progreso del adulto + período activos
  const cargarDatosClinicos = useCallback(async () => {
    if (!adultoId || !periodoId) {
      setValoraciones([]);
      setProgreso(null);
      return;
    }

    try {
      setCargandoClinico(true);
      setError(null);
      const [listaVal, resumenProg] = await Promise.all([
        getValoracionesPorAdultoYPeriodo(adultoId, periodoId),
        getProgresoAdultoMes(adultoId, periodoId),
      ]);
      setValoraciones(listaVal);
      setProgreso(resumenProg);
    } catch (err) {
      console.error('Error al cargar valoraciones clínicas:', err);
      setError('No se pudieron consultar las valoraciones clínicas para esta selección.');
    } finally {
      setCargandoClinico(false);
    }
  }, [adultoId, periodoId]);

  useEffect(() => {
    cargarBase();
  }, [cargarBase]);

  useEffect(() => {
    cargarDatosClinicos();
  }, [cargarDatosClinicos]);

  // Mapa rápido por area_atencion_id
  const mapaValoraciones = useMemo(
    () => new Map(valoraciones.map((v) => [v.area_atencion_id, v])),
    [valoraciones]
  );

  const areasEnPlanSet = useMemo(
    () => new Set((progreso?.detalle_areas || []).map((d) => d.area_atencion_id)),
    [progreso]
  );

  return (
    <div className="space-y-6">
      {/* 1. Encabezado */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-xl">
            <ClipboardList className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Valoraciones Clínicas y Psicosociales
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Diligenciamiento de historias clínicas por especialidad, control de borradores e
              inmutabilidad al finalizar
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user?.areasAsignadas && user.areasAsignadas.length > 0 && (
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
              <Stethoscope className="h-3.5 w-3.5 text-emerald-600" />
              <span className="text-slate-500">Tus áreas:</span>
              <span className="font-semibold text-slate-800">
                {user.areasAsignadas.map((a) => a.nombre).join(', ')}
              </span>
            </div>
          )}

          <button
            onClick={cargarDatosClinicos}
            disabled={cargandoBase || cargandoClinico}
            title="Actualizar valoraciones"
            className="p-2.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
          >
            <RefreshCw
              className={`h-4 w-4 ${cargandoBase || cargandoClinico ? 'animate-spin' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Alerta de Error */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-rose-700 text-xs">
          <AlertCircle className="h-5 w-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 2. Selectores de Contexto (Período + Adulto Mayor) */}
      {cargandoBase ? (
        <div className="bg-white p-10 rounded-2xl border border-slate-200 flex items-center justify-center gap-3 text-slate-500 text-xs">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
          <span>Cargando períodos, beneficiarios y áreas clínicas...</span>
        </div>
      ) : periodos.length === 0 || adultos.length === 0 ? (
        <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center space-y-2 text-slate-600">
          <p className="font-bold text-slate-800 text-sm">
            Configuración previa requerida
          </p>
          <p className="text-xs text-slate-500">
            Para diligenciar valoraciones debe existir al menos un <strong>Período Mensual</strong>{' '}
            en Seguimiento y un <strong>Adulto Mayor activo</strong> registrado.
          </p>
        </div>
      ) : (
        <>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            {/* Selector de Período */}
            <div className="lg:col-span-4">
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                1. Período Mensual
              </label>
              <div className="flex items-center gap-2">
                <select
                  value={periodoId}
                  onChange={(e) => setPeriodoId(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                >
                  {periodos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre || p.anio_mes} ({p.anio_mes}) — {p.estado}
                    </option>
                  ))}
                </select>
                {periodoSeleccionado && (
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold rounded-lg border ${
                      periodoSeleccionado.estado === 'ABIERTO'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-300'
                    }`}
                  >
                    {periodoSeleccionado.estado === 'ABIERTO' ? (
                      <Unlock className="h-3 w-3" />
                    ) : (
                      <Lock className="h-3 w-3" />
                    )}
                    {periodoSeleccionado.estado}
                  </span>
                )}
              </div>
            </div>

            {/* Filtro rápido de Adulto Mayor */}
            <div className="lg:col-span-3">
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Buscar Beneficiario
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={busquedaAdulto}
                  onChange={(e) => setBusquedaAdulto(e.target.value)}
                  placeholder="Filtrar por cédula o nombre..."
                  className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Selector de Adulto Mayor */}
            <div className="lg:col-span-5">
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                2. Adulto Mayor Seleccionado ({adultosFiltrados.length})
              </label>
              <select
                value={adultoId}
                onChange={(e) => setAdultoId(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
              >
                {adultosFiltrados.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nombres} {a.apellidos} — {a.tipo_documento} {a.numero_documento}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 3. Tarjeta Resumen del Paciente y Progreso del Mes */}
          {adultoSeleccionado && (
            <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-5 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-xl">
                  <User className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold leading-tight">
                    {adultoSeleccionado.nombres} {adultoSeleccionado.apellidos}
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {adultoSeleccionado.tipo_documento} {adultoSeleccionado.numero_documento} • EPS:{' '}
                    {adultoSeleccionado.eps || 'No registrada'} • RH:{' '}
                    {adultoSeleccionado.grupo_sanguineo || 'N/A'}
                  </p>
                </div>
              </div>

              {progreso && (
                <div className="bg-slate-800/80 border border-slate-700 rounded-xl px-4 py-3 min-w-[240px]">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-300 font-medium">Cumplimiento Plan Mensual</span>
                    <span className="font-extrabold text-emerald-400">
                      {progreso.metricas.porcentaje_completitud}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${progreso.metricas.porcentaje_completitud}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400 mt-1.5">
                    <span>Finalizadas: {progreso.metricas.areas_finalizadas}</span>
                    <span>Borrador: {progreso.metricas.areas_en_borrador}</span>
                    <span>Pendientes: {progreso.metricas.areas_pendientes}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 4. Grid de Especialidades / Valoraciones */}
          {cargandoClinico ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white p-5 rounded-2xl border border-slate-200 animate-pulse space-y-3"
                >
                  <div className="h-5 bg-slate-200 rounded w-36"></div>
                  <div className="h-4 bg-slate-100 rounded w-full"></div>
                  <div className="h-8 bg-slate-100 rounded w-32 ml-auto"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {areas.map((area) => {
                const val = mapaValoraciones.get(area.id) || null;
                const estaEnPlan = areasEnPlanSet.has(area.id);
                const habilitadaParaUsuario = puedeOperarArea(area.id);
                const periodoAbierto = periodoSeleccionado?.estado === 'ABIERTO';

                const estado = val ? val.estado : 'PENDIENTE';

                return (
                  <div
                    key={area.id}
                    className={`bg-white rounded-2xl border p-5 shadow-xs flex flex-col justify-between transition hover:shadow-md ${
                      estado === 'FINALIZADA'
                        ? 'border-emerald-200 bg-emerald-50/15'
                        : estado === 'BORRADOR'
                        ? 'border-amber-200 bg-amber-50/15'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="space-y-3">
                      {/* Header de Tarjeta */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-base text-slate-900">{area.nombre}</h3>
                            {area.codigo && (
                              <span className="font-mono text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200">
                                {area.codigo}
                              </span>
                            )}
                          </div>
                          {estaEnPlan && (
                            <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                              <Sparkles className="h-3 w-3" />
                              Obligatoria en el Plan del Mes
                            </span>
                          )}
                        </div>

                        {/* Badge Estado */}
                        {estado === 'FINALIZADA' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            FINALIZADA
                          </span>
                        ) : estado === 'BORRADOR' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                            <Clock className="h-3.5 w-3.5" />
                            BORRADOR
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                            <CircleDashed className="h-3.5 w-3.5" />
                            PENDIENTE
                          </span>
                        )}
                      </div>

                      {/* Resumen clínico si existe valoración */}
                      {val ? (
                        <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl text-xs space-y-1">
                          <p className="text-slate-700 line-clamp-2">
                            <strong className="text-slate-900">Diagnóstico:</strong>{' '}
                            {val.diagnostico || 'Sin diagnóstico textual aún.'}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Profesional:{' '}
                            <strong className="text-slate-700">
                              {val.profesional?.nombre_completo || 'Registrado'}
                            </strong>{' '}
                            •{' '}
                            {new Date(val.updated_at).toLocaleDateString('es-CO')}
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 leading-relaxed">
                          {area.descripcion ||
                            'No se ha registrado valoración de esta especialidad en el período seleccionado.'}
                        </p>
                      )}
                    </div>

                    {/* Footer de Tarjeta / Acciones */}
                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                      {!habilitadaParaUsuario ? (
                        <span className="text-[11px] text-amber-700 font-medium">
                          Sin especialidad asignada
                        </span>
                      ) : !periodoAbierto && estado !== 'FINALIZADA' ? (
                        <span className="text-[11px] text-slate-400">Período cerrado</span>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          {estado === 'FINALIZADA'
                            ? 'Registro inmutable'
                            : 'Formulario clínico JSONB'}
                        </span>
                      )}

                      {estado === 'FINALIZADA' ? (
                        <button
                          onClick={() => setAreaEnModal(area)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Ver Expediente</span>
                        </button>
                      ) : estado === 'BORRADOR' ? (
                        <button
                          onClick={() => setAreaEnModal(area)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition"
                        >
                          {habilitadaParaUsuario && periodoAbierto ? (
                            <>
                              <FileEdit className="h-3.5 w-3.5" />
                              <span>Continuar Borrador</span>
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              <span>Ver Borrador</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <button
                          onClick={() => setAreaEnModal(area)}
                          disabled={!habilitadaParaUsuario || !periodoAbierto}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          <span>Iniciar Valoración</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Modal Clínico Dinámico */}
      <ValoracionModal
        isOpen={Boolean(areaEnModal)}
        onClose={() => setAreaEnModal(null)}
        onSuccess={cargarDatosClinicos}
        adulto={adultoSeleccionado}
        area={areaEnModal}
        periodo={periodoSeleccionado}
        valoracionExistente={areaEnModal ? mapaValoraciones.get(areaEnModal.id) || null : null}
        puedeEditarArea={areaEnModal ? puedeOperarArea(areaEnModal.id) : false}
      />
    </div>
  );
};

export default ValoracionesPage;
