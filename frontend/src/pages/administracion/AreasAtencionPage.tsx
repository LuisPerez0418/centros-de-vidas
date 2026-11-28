import React, { useState, useEffect, useMemo } from 'react';
import { AreaAtencion } from '../../types/administracion.types';
import { getAreas } from '../../services/areas.service';
import { AreaModal } from '../../components/administracion/AreaModal';
import {
  Layers,
  Plus,
  Search,
  Edit3,
  AlertCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

export const AreasAtencionPage: React.FC = () => {
  const [areas, setAreas] = useState<AreaAtencion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [terminoBusqueda, setTerminoBusqueda] = useState('');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [areaSeleccionada, setAreaSeleccionada] = useState<AreaAtencion | null>(null);

  const cargarAreas = async () => {
    try {
      setCargando(true);
      setError(null);
      const datos = await getAreas(true); // Incluir inactivas para administración
      setAreas(datos);
    } catch (err: any) {
      console.error('Error al cargar áreas de atención:', err);
      setError('No se pudo cargar el catálogo de áreas de atención.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarAreas();
  }, []);

  const areasFiltradas = useMemo(() => {
    const termino = terminoBusqueda.toLowerCase().trim();
    return areas.filter((a) => {
      const matchNombre = a.nombre.toLowerCase().includes(termino);
      const matchCodigo = a.codigo ? a.codigo.toLowerCase().includes(termino) : false;
      const matchDesc = a.descripcion ? a.descripcion.toLowerCase().includes(termino) : false;
      return matchNombre || matchCodigo || matchDesc;
    });
  }, [areas, terminoBusqueda]);

  const handleCrear = () => {
    setAreaSeleccionada(null);
    setModalAbierto(true);
  };

  const handleEditar = (area: AreaAtencion) => {
    setAreaSeleccionada(area);
    setModalAbierto(true);
  };

  return (
    <div className="space-y-6">
      {/* 1. Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-xl">
            <Layers className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Catálogo de Áreas de Atención
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Especialidades clínicas y áreas asistenciales configuradas para el Centro de Vida
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={cargarAreas}
            disabled={cargando}
            title="Recargar catálogo"
            className="p-2.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
          >
            <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleCrear}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-sm transition"
          >
            <Plus className="h-4 w-4" />
            <span>Nueva Área</span>
          </button>
        </div>
      </div>

      {/* 2. Barra de Búsqueda y Métricas */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={terminoBusqueda}
            onChange={(e) => setTerminoBusqueda(e.target.value)}
            placeholder="Buscar por nombre o código de área..."
            className="w-full pl-10 pr-4 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500">Total en catálogo:</span>
          <span className="font-bold text-slate-900 bg-slate-100 px-2 py-1 rounded">
            {areas.length} áreas
          </span>
          <span className="text-emerald-600 bg-emerald-50 px-2 py-1 rounded font-semibold border border-emerald-200">
            {areas.filter((a) => a.activa).length} activas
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

      {/* 3. Tarjetas Grid de Áreas */}
      {cargando ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-200 animate-pulse space-y-3">
              <div className="h-5 bg-slate-200 rounded w-32"></div>
              <div className="h-4 bg-slate-100 rounded w-full"></div>
              <div className="h-4 bg-slate-100 rounded w-2/3"></div>
            </div>
          ))}
        </div>
      ) : areasFiltradas.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-500 space-y-3">
          <div className="p-3 bg-slate-100 rounded-full w-fit mx-auto text-slate-400">
            <Layers className="h-8 w-8" />
          </div>
          <p className="font-semibold text-slate-700 text-sm">No se encontraron áreas de atención</p>
          <p className="text-xs text-slate-400">
            {terminoBusqueda
              ? 'No hay áreas que coincidan con la búsqueda.'
              : 'Aún no se han configurado áreas de atención en este Centro.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {areasFiltradas.map((area) => (
            <div
              key={area.id}
              className={`bg-white rounded-2xl border p-5 shadow-xs transition hover:shadow-md flex flex-col justify-between ${
                area.activa ? 'border-slate-200' : 'border-slate-200 bg-slate-50/70 opacity-75'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base text-slate-900">{area.nombre}</span>
                    {area.codigo && (
                      <span className="font-mono text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200">
                        {area.codigo}
                      </span>
                    )}
                  </div>
                  <span
                    className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                      area.activa
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-200 text-slate-600 border-slate-300'
                    }`}
                  >
                    {area.activa ? 'ACTIVA' : 'INACTIVA'}
                  </span>
                </div>

                <p className="text-xs text-slate-600 line-clamp-3 mb-4 leading-relaxed">
                  {area.descripcion || 'Sin descripción detallada registrada.'}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                {area.obligatoria_por_defecto ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                    <Sparkles className="h-3 w-3" />
                    Obligatoria en Mes
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400">Opcional / A demanda</span>
                )}

                <button
                  onClick={() => handleEditar(area)}
                  className="inline-flex items-center gap-1 text-slate-600 hover:text-emerald-700 font-medium px-2 py-1 rounded hover:bg-emerald-50 transition"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Editar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <AreaModal
        isOpen={modalAbierto}
        onClose={() => setModalAbierto(false)}
        onSuccess={cargarAreas}
        areaAEditar={areaSeleccionada}
      />
    </div>
  );
};

export default AreasAtencionPage;
