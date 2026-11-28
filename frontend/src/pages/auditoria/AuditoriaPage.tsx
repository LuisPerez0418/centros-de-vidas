import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { AuditLogItem } from '../../types/auditoria.types';
import { getAuditLogs } from '../../services/auditoria.service';
import {
  ShieldCheck,
  Search,
  Filter,
  RefreshCw,
  AlertCircle,
  Eye,
  X,
  Clock,
  User,
  Database,
} from 'lucide-react';

export const AuditoriaPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filtros
  const [terminoBusqueda, setTerminoBusqueda] = useState('');
  const [filtroEntidad, setFiltroEntidad] = useState('');
  const [filtroAccion, setFiltroAccion] = useState('');

  // Modal de inspección de snapshot JSON
  const [logSeleccionado, setLogSeleccionado] = useState<AuditLogItem | null>(null);

  const cargarLogs = useCallback(async () => {
    try {
      setCargando(true);
      setError(null);
      const datos = await getAuditLogs({
        entidad_afectada: filtroEntidad || undefined,
        accion: filtroAccion || undefined,
        limit: 200,
      });
      setLogs(datos);
    } catch (err) {
      console.error('Error al cargar registros de auditoría:', err);
      setError(
        'No se pudo cargar el historial de auditoría. Verifique sus permisos o conexión.'
      );
    } finally {
      setCargando(false);
    }
  }, [filtroEntidad, filtroAccion]);

  useEffect(() => {
    cargarLogs();
  }, [cargarLogs]);

  const accionesDisponibles = useMemo(() => {
    const set = new Set(logs.map((l) => l.accion));
    return Array.from(set).sort();
  }, [logs]);

  const logsFiltrados = useMemo(() => {
    const q = terminoBusqueda.toLowerCase().trim();
    if (!q) return logs;
    return logs.filter((item) => {
      const usuario = item.usuario?.nombre_completo?.toLowerCase() || '';
      const doc = item.usuario?.documento?.toLowerCase() || '';
      const accion = item.accion.toLowerCase();
      const entidad = item.entidad_afectada.toLowerCase();
      const entidadId = item.entidad_id.toLowerCase();
      return (
        usuario.includes(q) ||
        doc.includes(q) ||
        accion.includes(q) ||
        entidad.includes(q) ||
        entidadId.includes(q)
      );
    });
  }, [logs, terminoBusqueda]);

  const estiloBadgeAccion = (accion: string): string => {
    if (accion.includes('CERRAR') || accion.includes('SUSPENDER')) {
      return 'bg-rose-50 text-rose-700 border-rose-200';
    }
    if (accion.includes('FINALIZAR') || accion.includes('ABRIR') || accion.includes('CREAR')) {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (accion.includes('PASSWORD') || accion.includes('CLAVE')) {
      return 'bg-amber-50 text-amber-800 border-amber-200';
    }
    return 'bg-blue-50 text-blue-700 border-blue-200';
  };

  return (
    <div className="space-y-6">
      {/* 1. Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-xl">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Auditoría del Sistema (Inmutable)
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Registro cronológico de solo lectura (*append-only*) de eventos críticos del Centro
              de Vida
            </p>
          </div>
        </div>

        <button
          onClick={cargarLogs}
          disabled={cargando}
          title="Recargar historial"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition self-start sm:self-center"
        >
          <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
          <span>Actualizar</span>
        </button>
      </div>

      {/* 2. Barra de Filtros */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col lg:flex-row gap-3 justify-between items-center">
        <div className="relative w-full lg:w-80">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={terminoBusqueda}
            onChange={(e) => setTerminoBusqueda(e.target.value)}
            placeholder="Buscar por usuario, documento, acción o ID..."
            className="w-full pl-10 pr-4 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <Filter className="h-4 w-4 text-slate-400 hidden sm:block" />

          <select
            value={filtroEntidad}
            onChange={(e) => setFiltroEntidad(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white font-medium text-slate-700"
          >
            <option value="">Todas las Entidades</option>
            <option value="PeriodoMensual">PeriodoMensual</option>
            <option value="Valoracion">Valoracion</option>
            <option value="Usuario">Usuario</option>
            <option value="CentroVida">CentroVida</option>
          </select>

          <select
            value={filtroAccion}
            onChange={(e) => setFiltroAccion(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white font-medium text-slate-700"
          >
            <option value="">Todas las Acciones</option>
            {accionesDisponibles.map((acc) => (
              <option key={acc} value={acc}>
                {acc}
              </option>
            ))}
          </select>

          <span className="text-xs bg-slate-100 text-slate-600 px-3 py-2 rounded-lg font-semibold">
            Eventos: {logsFiltrados.length}
          </span>
        </div>
      </div>

      {/* Alerta de Error */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-rose-700 text-xs">
          <AlertCircle className="h-5 w-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 3. Tabla Inmutable de Auditoría */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">Fecha y Hora</th>
                <th className="py-3.5 px-4">Usuario Responsable</th>
                <th className="py-3.5 px-4">Acción</th>
                <th className="py-3.5 px-4">Entidad Afectada</th>
                <th className="py-3.5 px-4 text-right">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {cargando ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="py-4 px-4"><div className="h-4 bg-slate-200 rounded w-32"></div></td>
                    <td className="py-4 px-4"><div className="h-4 bg-slate-200 rounded w-40"></div></td>
                    <td className="py-4 px-4"><div className="h-5 bg-slate-200 rounded-full w-32"></div></td>
                    <td className="py-4 px-4"><div className="h-4 bg-slate-200 rounded w-28"></div></td>
                    <td className="py-4 px-4 text-right"><div className="h-6 bg-slate-200 rounded w-16 ml-auto"></div></td>
                  </tr>
                ))
              ) : logsFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 px-4 text-center text-slate-500">
                    <div className="max-w-xs mx-auto space-y-2">
                      <div className="p-3 bg-slate-100 rounded-full w-fit mx-auto text-slate-400">
                        <ShieldCheck className="h-8 w-8" />
                      </div>
                      <p className="font-semibold text-slate-700 text-sm">
                        No hay registros de auditoría
                      </p>
                      <p className="text-xs text-slate-400">
                        No se encontraron eventos para los filtros seleccionados.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                logsFiltrados.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4 whitespace-nowrap font-mono text-[11px] text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {new Date(item.created_at).toLocaleString('es-CO')}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      {item.usuario ? (
                        <div>
                          <div className="font-semibold text-slate-900">
                            {item.usuario.nombre_completo}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {item.usuario.documento} • {item.usuario.rol}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Sistema</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 text-[10px] font-bold rounded-full border font-mono ${estiloBadgeAccion(
                          item.accion
                        )}`}
                      >
                        {item.accion}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{item.entidad_afectada}</div>
                      <div className="text-[10px] text-slate-400 font-mono truncate max-w-[180px]">
                        ID: {item.entidad_id}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setLogSeleccionado(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 border border-slate-200 rounded-lg transition"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Inspeccionar</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Inspector de Snapshot de Auditoría */}
      {logSeleccionado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg">
                  <Database className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold font-mono">{logSeleccionado.accion}</h2>
                  <p className="text-xs text-slate-400">
                    {logSeleccionado.entidad_afectada} •{' '}
                    {new Date(logSeleccionado.created_at).toLocaleString('es-CO')}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setLogSeleccionado(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Ejecutor
                  </span>
                  <div className="flex items-center gap-1.5 font-semibold text-slate-800 mt-0.5">
                    <User className="h-3.5 w-3.5 text-emerald-600" />
                    <span>{logSeleccionado.usuario?.nombre_completo || 'Sistema'}</span>
                  </div>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    ID de Registro Afectado
                  </span>
                  <span className="font-mono text-slate-700 break-all">
                    {logSeleccionado.entidad_id}
                  </span>
                </div>
              </div>

              {logSeleccionado.datos_anteriores && (
                <div>
                  <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Estado Anterior (Snapshot)
                  </h4>
                  <pre className="p-3.5 bg-slate-900 text-slate-200 rounded-xl text-[11px] overflow-x-auto font-mono">
                    {JSON.stringify(logSeleccionado.datos_anteriores, null, 2)}
                  </pre>
                </div>
              )}

              {logSeleccionado.datos_nuevos && (
                <div>
                  <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Estado Nuevo / Metadatos
                  </h4>
                  <pre className="p-3.5 bg-slate-900 text-emerald-300 rounded-xl text-[11px] overflow-x-auto font-mono">
                    {JSON.stringify(logSeleccionado.datos_nuevos, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setLogSeleccionado(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditoriaPage;
