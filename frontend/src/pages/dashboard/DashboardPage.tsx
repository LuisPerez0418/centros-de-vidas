import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { PeriodoMensual } from '../../types/seguimiento.types';
import { DashboardResumenMes } from '../../types/dashboard.types';
import { getPeriodos } from '../../services/seguimiento.service';
import { getResumenMes, getMiCentro } from '../../services/dashboard.service';
import {
  Users,
  ClipboardCheck,
  Calendar,
  Activity,
  Clock,
  Lock,
  Unlock,
  RefreshCw,
  AlertCircle,
  BarChart3,
  ArrowRight,
  CalendarPlus,
  Stethoscope,
  UserCheck,
  Layers,
  Building2,
} from 'lucide-react';

interface AccesoRapido {
  titulo: string;
  descripcion: string;
  ruta: string;
  icono: React.ReactNode;
  color: string;
  roles: string[];
}

export const DashboardPage: React.FC = () => {
  const user = useAuthStore((state) => state.user);
  const updateCentroVidaInfo = useAuthStore((state) => state.updateCentroVidaInfo);

  const [periodos, setPeriodos] = useState<PeriodoMensual[]>([]);
  const [periodoSeleccionadoId, setPeriodoSeleccionadoId] = useState<string>('');
  const [resumen, setResumen] = useState<DashboardResumenMes | null>(null);

  const [cargandoPeriodos, setCargandoPeriodos] = useState(true);
  const [cargandoResumen, setCargandoResumen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const periodoSeleccionado = useMemo(
    () => periodos.find((p) => p.id === periodoSeleccionadoId) || null,
    [periodos, periodoSeleccionadoId]
  );

  // Hidratar identidad del Centro de Vida si la sesión previa no tenía nombre o NIT
  useEffect(() => {
    if (user && (!user.centroVidaNombre || !user.centroVidaNit)) {
      getMiCentro()
        .then((centro) => {
          updateCentroVidaInfo(centro.nombre, centro.nit);
        })
        .catch(() => {
          // Silencioso: no bloquea la carga del dashboard
        });
    }
  }, [user, updateCentroVidaInfo]);

  const cargarPeriodos = useCallback(async () => {
    try {
      setCargandoPeriodos(true);
      setError(null);
      const lista = await getPeriodos();
      setPeriodos(lista);

      if (lista.length > 0) {
        const abierto = lista.find((p) => p.estado === 'ABIERTO');
        setPeriodoSeleccionadoId((prev) =>
          prev && lista.some((p) => p.id === prev)
            ? prev
            : abierto
            ? abierto.id
            : lista[0].id
        );
      } else {
        setPeriodoSeleccionadoId('');
        setResumen(null);
      }
    } catch (err) {
      console.error('Error al cargar períodos en Dashboard:', err);
      setError('No se pudieron cargar los períodos mensuales del Centro de Vida.');
    } finally {
      setCargandoPeriodos(false);
    }
  }, []);

  const cargarResumen = useCallback(async (periodoId: string) => {
    if (!periodoId) {
      setResumen(null);
      return;
    }
    try {
      setCargandoResumen(true);
      setError(null);
      const data = await getResumenMes(periodoId);
      setResumen(data);
    } catch (err) {
      console.error('Error al cargar resumen mensual del Dashboard:', err);
      setError('No se pudieron consultar las métricas del período seleccionado.');
    } finally {
      setCargandoResumen(false);
    }
  }, []);

  useEffect(() => {
    cargarPeriodos();
  }, [cargarPeriodos]);

  useEffect(() => {
    if (periodoSeleccionadoId) {
      cargarResumen(periodoSeleccionadoId);
    }
  }, [periodoSeleccionadoId, cargarResumen]);

  // Accesos rápidos filtrados por RBAC
  const accesosRapidos: AccesoRapido[] = useMemo(() => {
    const todos: AccesoRapido[] = [
      {
        titulo: 'Diligenciar Valoraciones',
        descripcion: 'Registra notas clínicas JSONB y finaliza atenciones del mes',
        ruta: '/valoraciones',
        icono: <Stethoscope className="h-5 w-5" />,
        color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        roles: ['SUPER_ADMIN', 'ADMIN_CENTRO', 'COORDINADOR', 'PROFESIONAL'],
      },
      {
        titulo: 'Gestionar Planes del Mes',
        descripcion: 'Abre/cierra períodos y asigna áreas obligatorias por adulto mayor',
        ruta: '/seguimiento',
        icono: <Calendar className="h-5 w-5" />,
        color: 'bg-purple-50 text-purple-700 border-purple-200',
        roles: ['SUPER_ADMIN', 'ADMIN_CENTRO', 'COORDINADOR'],
      },
      {
        titulo: 'Censo de Adultos Mayores',
        descripcion: 'Consulta, registra o actualiza datos demográficos y acudientes',
        ruta: '/adultos-mayores',
        icono: <Users className="h-5 w-5" />,
        color: 'bg-blue-50 text-blue-700 border-blue-200',
        roles: ['SUPER_ADMIN', 'ADMIN_CENTRO', 'COORDINADOR', 'PROFESIONAL', 'AUXILIAR'],
      },
      {
        titulo: 'Equipo de Profesionales',
        descripcion: 'Administra usuarios, roles y asignación de especialidades',
        ruta: '/profesionales',
        icono: <UserCheck className="h-5 w-5" />,
        color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        roles: ['SUPER_ADMIN', 'ADMIN_CENTRO'],
      },
      {
        titulo: 'Catálogo de Áreas',
        descripcion: 'Configura las especialidades obligatorias del Centro de Vida',
        ruta: '/areas-atencion',
        icono: <Layers className="h-5 w-5" />,
        color: 'bg-amber-50 text-amber-700 border-amber-200',
        roles: ['SUPER_ADMIN', 'ADMIN_CENTRO'],
      },
    ];

    const rolActual = user?.rol || '';
    return todos.filter((item) => item.roles.includes(rolActual));
  }, [user?.rol]);

  const estaCargandoKpis = cargandoPeriodos || cargandoResumen;

  return (
    <div className="space-y-6">
      {/* 1. Banner Institucional Multi-tenant y Selector de Período */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/20 text-emerald-400 rounded-full text-xs font-semibold uppercase tracking-wider mb-2">
              <Building2 className="h-3.5 w-3.5" />
              <span>{user?.centroVidaNombre || 'Centro de Vida'}</span>
              {user?.centroVidaNit && (
                <span className="text-emerald-300/80 font-mono">• NIT {user.centroVidaNit}</span>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              Bienvenido, {user?.nombre || 'Usuario'}
            </h1>
            <p className="text-slate-300 text-xs mt-1">
              Panel de control operativo en tiempo real • Rol:{' '}
              <strong className="text-emerald-400">{user?.rol?.replace('_', ' ')}</strong>
            </p>
          </div>

          {/* Selector de Período Mensual */}
          <div className="flex flex-wrap items-center gap-2.5 bg-slate-800/80 border border-slate-700 rounded-xl p-3">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-400 shrink-0" />
              <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
                Período:
              </label>
            </div>

            {periodos.length > 0 ? (
              <select
                value={periodoSeleccionadoId}
                onChange={(e) => setPeriodoSeleccionadoId(e.target.value)}
                disabled={estaCargandoKpis}
                className="px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white border border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none min-w-[200px]"
              >
                {periodos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre || `Período ${p.anio_mes}`} ({p.anio_mes}) — {p.estado}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-xs text-slate-400 italic">Sin períodos registrados</span>
            )}

            <button
              onClick={() =>
                periodoSeleccionadoId ? cargarResumen(periodoSeleccionadoId) : cargarPeriodos()
              }
              disabled={estaCargandoKpis}
              title="Actualizar métricas"
              className="p-2 bg-slate-700/70 hover:bg-slate-700 text-slate-200 rounded-lg transition"
            >
              <RefreshCw className={`h-4 w-4 ${estaCargandoKpis ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Alerta de Error */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-rose-700 text-xs">
          <AlertCircle className="h-5 w-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 2. Estado Vacío si aún no hay períodos creados */}
      {!cargandoPeriodos && periodos.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center space-y-4">
          <div className="p-4 bg-emerald-50 text-emerald-600 rounded-full w-fit mx-auto">
            <CalendarPlus className="h-10 w-10" />
          </div>
          <div className="max-w-md mx-auto">
            <h2 className="text-lg font-bold text-slate-900">
              Inicia la operación mensual de {user?.centroVidaNombre || 'tu Centro de Vida'}
            </h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Aún no existe ningún período mensual abierto. Abre el primer ciclo operativo (ej.
              Noviembre 2026) para asignar planes obligatorios y visualizar los indicadores de
              cumplimiento aquí.
            </p>
          </div>
          <Link
            to="/seguimiento"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-sm transition"
          >
            <CalendarPlus className="h-4 w-4" />
            <span>Ir a Seguimiento y Abrir Primer Mes</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <>
          {/* 3. Tarjetas KPI Reales */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {estaCargandoKpis || !resumen ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm animate-pulse space-y-3"
                >
                  <div className="h-3 bg-slate-200 rounded w-28"></div>
                  <div className="h-7 bg-slate-200 rounded w-20"></div>
                  <div className="h-3 bg-slate-100 rounded w-36"></div>
                </div>
              ))
            ) : (
              <>
                {/* KPI 1: Adultos Mayores activos / en seguimiento */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">
                      Adultos en Seguimiento
                    </p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">
                      {resumen.adultos_mayores.con_plan_en_periodo}{' '}
                      <span className="text-sm font-normal text-slate-400">
                        / {resumen.adultos_mayores.total_activos_centro}
                      </span>
                    </p>
                    <span className="text-[11px] text-blue-600 font-medium">
                      Activos en el Centro de Vida
                    </span>
                  </div>
                  <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                    <Users className="h-6 w-6" />
                  </div>
                </div>

                {/* KPI 2: Valoraciones Finalizadas vs Asignadas */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                  <div className="flex-1 pr-3">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">
                      Avance de Valoraciones
                    </p>
                    <p className="text-2xl font-bold text-emerald-700 mt-1">
                      {resumen.cumplimiento_planes.planes_completados}{' '}
                      <span className="text-sm font-normal text-slate-400">
                        / {resumen.cumplimiento_planes.total_planes_asignados}
                      </span>
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-emerald-600 h-1.5 rounded-full transition-all duration-300"
                          style={{
                            width: `${resumen.cumplimiento_planes.porcentaje_completitud_global}%`,
                          }}
                        />
                      </div>
                      <span className="text-[11px] font-bold text-emerald-700">
                        {resumen.cumplimiento_planes.porcentaje_completitud_global}%
                      </span>
                    </div>
                  </div>
                  <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
                    <ClipboardCheck className="h-6 w-6" />
                  </div>
                </div>

                {/* KPI 3: Pendientes y en Borrador */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">
                      Pendientes por Finalizar
                    </p>
                    <p className="text-2xl font-bold text-rose-600 mt-1">
                      {resumen.cumplimiento_planes.planes_pendientes}
                    </p>
                    <span className="text-[11px] text-amber-600 font-semibold">
                      {resumen.valoraciones.en_borrador} en borrador actualmente
                    </span>
                  </div>
                  <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
                    <Clock className="h-6 w-6" />
                  </div>
                </div>

                {/* KPI 4: Estado del Período */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">
                      Estado del Período
                    </p>
                    <p className="text-xl font-bold text-slate-900 mt-1">
                      {resumen.periodo.nombre || resumen.periodo.anio_mes}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        resumen.periodo.estado === 'ABIERTO'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-300'
                      }`}
                    >
                      {resumen.periodo.estado === 'ABIERTO' ? (
                        <Unlock className="h-3 w-3" />
                      ) : (
                        <Lock className="h-3 w-3" />
                      )}
                      {resumen.periodo.estado}
                    </span>
                  </div>
                  <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                    <Calendar className="h-6 w-6" />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* 4. Desglose Visual por Área de Atención */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Avance por Área de Atención —{' '}
                  {periodoSeleccionado?.nombre || periodoSeleccionado?.anio_mes}
                </h2>
              </div>
              <Link
                to="/seguimiento"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
              >
                <span>Ver detalle en Seguimiento</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {estaCargandoKpis ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 animate-pulse space-y-2.5"
                  >
                    <div className="h-4 bg-slate-200 rounded w-32"></div>
                    <div className="h-2.5 bg-slate-200 rounded w-full"></div>
                    <div className="h-3 bg-slate-100 rounded w-44"></div>
                  </div>
                ))}
              </div>
            ) : !resumen || resumen.areas_con_mas_pendientes.length === 0 ? (
              <div className="p-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                No hay planes de atención asignados para este período todavía. Dirígete a{' '}
                <Link to="/seguimiento" className="text-emerald-700 font-semibold hover:underline">
                  Seguimiento Mensual
                </Link>{' '}
                para asignar las áreas obligatorias.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {resumen.areas_con_mas_pendientes.map((area) => (
                  <div
                    key={area.area_atencion_id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-slate-900">{area.area_nombre}</span>
                      <span className="text-xs font-extrabold text-emerald-700">
                        {area.porcentaje_avance}%
                      </span>
                    </div>

                    <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
                      <div
                        className={`h-2.5 rounded-full transition-all duration-300 ${
                          area.porcentaje_avance === 100
                            ? 'bg-emerald-600'
                            : area.porcentaje_avance > 0
                            ? 'bg-emerald-500'
                            : 'bg-slate-300'
                        }`}
                        style={{ width: `${area.porcentaje_avance}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-600 gap-2">
                      <span>
                        Completadas:{' '}
                        <strong className="text-emerald-700">{area.finalizadas}</strong> de{' '}
                        <strong>{area.total_asignadas}</strong>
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
                          {area.pendientes_por_finalizar === 0
                            ? 'Al día'
                            : `${area.pendientes_por_finalizar} faltantes`}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* 5. Accesos Rápidos según Rol (RBAC) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Accesos Rápidos</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {accesosRapidos.map((acceso) => (
            <Link
              key={acceso.ruta}
              to={acceso.ruta}
              className="group p-4 rounded-xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/30 transition flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className={`p-2.5 rounded-xl border shrink-0 ${acceso.color}`}>
                  {acceso.icono}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition">
                    {acceso.titulo}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    {acceso.descripcion}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition shrink-0 mt-1" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
