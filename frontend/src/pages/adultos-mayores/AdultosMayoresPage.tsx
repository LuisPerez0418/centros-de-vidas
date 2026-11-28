import React, { useState, useEffect, useMemo } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { AdultoMayor } from '../../types/adultoMayor.types';
import { getAdultosMayores } from '../../services/adultosMayores.service';
import { AdultoMayorModal } from '../../components/adultos-mayores/AdultoMayorModal';
import {
  Users,
  Plus,
  Search,
  Filter,
  Edit2,
  Eye,
  Phone,
  AlertCircle,
  RefreshCw,
  HeartPulse,
} from 'lucide-react';

export const AdultosMayoresPage: React.FC = () => {
  const user = useAuthStore((state) => state.user);

  // Estados de datos
  const [adultos, setAdultos] = useState<AdultoMayor[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estados de filtros
  const [terminoBusqueda, setTerminoBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'ACTIVO' | 'TODOS'>('ACTIVO');

  // Estados del modal
  const [modalAbierto, setModalAbierto] = useState(false);
  const [adultoSeleccionado, setAdultoSeleccionado] = useState<AdultoMayor | null>(null);

  // Control RBAC: Solo administradores, coordinadores y auxiliares pueden crear/editar
  const rolesEscritura = ['SUPER_ADMIN', 'ADMIN_CENTRO', 'COORDINADOR', 'AUXILIAR'];
  const puedeEditar = rolesEscritura.includes(user?.rol || '');

  // Cargar datos desde el Backend API
  const cargarAdultos = async () => {
    try {
      setCargando(true);
      setError(null);
      const incluirInactivos = filtroEstado === 'TODOS';
      const datos = await getAdultosMayores(incluirInactivos);
      setAdultos(datos);
    } catch (err: any) {
      console.error('Error al cargar adultos mayores:', err);
      setError('No se pudo cargar la lista de adultos mayores. Verifique su conexión con el backend.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarAdultos();
  }, [filtroEstado]);

  // Función para calcular edad precisa a partir de la fecha de nacimiento
  const calcularEdad = (fechaNacimientoStr: string): number | string => {
    if (!fechaNacimientoStr) return 'N/A';
    const nacimiento = new Date(fechaNacimientoStr);
    const hoy = new Date();
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const m = hoy.getMonth() - nacimiento.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) {
      edad--;
    }
    return edad > 0 ? `${edad} años` : 'N/A';
  };

  // Filtrado reactivo en cliente (búsqueda por cédula, nombres o apellidos)
  const adultosFiltrados = useMemo(() => {
    const termino = terminoBusqueda.toLowerCase().trim();
    return adultos.filter((adulto) => {
      const matchDoc = adulto.numero_documento.toLowerCase().includes(termino);
      const matchNombres = adulto.nombres.toLowerCase().includes(termino);
      const matchApellidos = adulto.apellidos.toLowerCase().includes(termino);
      const matchCompleto = `${adulto.nombres} ${adulto.apellidos}`.toLowerCase().includes(termino);
      const matchEps = adulto.eps ? adulto.eps.toLowerCase().includes(termino) : false;

      return matchDoc || matchNombres || matchApellidos || matchCompleto || matchEps;
    });
  }, [adultos, terminoBusqueda]);

  const handleAbrirCrear = () => {
    setAdultoSeleccionado(null);
    setModalAbierto(true);
  };

  const handleAbrirEditar = (adulto: AdultoMayor) => {
    setAdultoSeleccionado(adulto);
    setModalAbierto(true);
  };

  return (
    <div className="space-y-6">
      {/* 1. Encabezado de la Página */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-xl">
            <Users className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Gestión de Adultos Mayores
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Censo institucional de beneficiarios y expedientes del Centro de Vida
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={cargarAdultos}
            disabled={cargando}
            title="Recargar listado"
            className="p-2.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
          >
            <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
          </button>

          {puedeEditar && (
            <button
              onClick={handleAbrirCrear}
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-sm shadow-emerald-950/20 transition duration-150"
            >
              <Plus className="h-4 w-4" />
              <span>Nuevo Adulto Mayor</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Barra de Filtros y Búsqueda */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Input de Búsqueda */}
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={terminoBusqueda}
            onChange={(e) => setTerminoBusqueda(e.target.value)}
            placeholder="Buscar por cédula, nombre, apellido o EPS..."
            className="w-full pl-10 pr-4 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
        </div>

        {/* Filtros de Estado */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter className="h-4 w-4 text-slate-400" />
          <span className="text-xs text-slate-500 font-medium">Estado:</span>
          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs">
            <button
              onClick={() => setFiltroEstado('ACTIVO')}
              className={`px-3 py-1 rounded-md font-medium transition ${
                filtroEstado === 'ACTIVO'
                  ? 'bg-white text-emerald-700 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Solo Activos
            </button>
            <button
              onClick={() => setFiltroEstado('TODOS')}
              className={`px-3 py-1 rounded-md font-medium transition ${
                filtroEstado === 'TODOS'
                  ? 'bg-white text-emerald-700 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Todos los Registros
            </button>
          </div>

          <div className="text-xs bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg font-semibold ml-2">
            Total: {adultosFiltrados.length}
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

      {/* 3. Tabla Principal de Adultos Mayores */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">Documento</th>
                <th className="py-3.5 px-4">Beneficiario</th>
                <th className="py-3.5 px-4">Edad</th>
                <th className="py-3.5 px-4">Salud / EPS</th>
                <th className="py-3.5 px-4">Acudiente de Contacto</th>
                <th className="py-3.5 px-4 text-center">Estado</th>
                <th className="py-3.5 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {cargando ? (
                // Skeletons de carga
                Array.from({ length: 4 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="py-4 px-4">
                      <div className="h-4 bg-slate-200 rounded w-24"></div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 bg-slate-200 rounded w-40 mb-1"></div>
                      <div className="h-3 bg-slate-100 rounded w-20"></div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 bg-slate-200 rounded w-16"></div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 bg-slate-200 rounded w-28"></div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 bg-slate-200 rounded w-32"></div>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <div className="h-5 bg-slate-200 rounded-full w-14 mx-auto"></div>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="h-6 bg-slate-200 rounded w-16 ml-auto"></div>
                    </td>
                  </tr>
                ))
              ) : adultosFiltrados.length === 0 ? (
                // Estado Vacío
                <tr>
                  <td colSpan={7} className="py-12 px-4 text-center text-slate-500">
                    <div className="max-w-xs mx-auto space-y-3">
                      <div className="p-3 bg-slate-100 rounded-full w-fit mx-auto text-slate-400">
                        <Users className="h-8 w-8" />
                      </div>
                      <p className="font-semibold text-slate-700 text-sm">
                        No se encontraron adultos mayores
                      </p>
                      <p className="text-xs text-slate-400">
                        {terminoBusqueda
                          ? 'No hay registros que coincidan con los criterios de búsqueda.'
                          : 'Aún no se han registrado beneficiarios en este Centro de Vida.'}
                      </p>
                      {puedeEditar && !terminoBusqueda && (
                        <button
                          onClick={handleAbrirCrear}
                          className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Registrar el Primer Adulto Mayor
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                adultosFiltrados.map((adulto) => (
                  <tr key={adulto.id} className="hover:bg-slate-50/70 transition">
                    {/* Documento */}
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-900">
                      <span className="inline-block px-1.5 py-0.5 text-[10px] bg-slate-100 border border-slate-200 rounded text-slate-600 mr-1.5">
                        {adulto.tipo_documento}
                      </span>
                      {adulto.numero_documento}
                    </td>

                    {/* Nombre y Sexo */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">
                        {adulto.nombres} {adulto.apellidos}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {adulto.sexo || 'Sin especificar'} • Ingreso:{' '}
                        {adulto.fecha_ingreso
                          ? new Date(adulto.fecha_ingreso).toLocaleDateString('es-CO')
                          : 'N/A'}
                      </div>
                    </td>

                    {/* Edad Calculada */}
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-800">
                        {calcularEdad(adulto.fecha_nacimiento)}
                      </span>
                      <span className="block text-[10px] text-slate-400">
                        {adulto.fecha_nacimiento
                          ? new Date(adulto.fecha_nacimiento).toLocaleDateString('es-CO')
                          : ''}
                      </span>
                    </td>

                    {/* Salud / EPS */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <HeartPulse className="h-3.5 w-3.5 text-rose-500" />
                        <span className="font-medium text-slate-800">{adulto.eps || 'Sin EPS'}</span>
                      </div>
                      {adulto.grupo_sanguineo && (
                        <span className="inline-block mt-0.5 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200 font-mono">
                          {adulto.grupo_sanguineo}
                        </span>
                      )}
                    </td>

                    {/* Acudiente */}
                    <td className="py-3.5 px-4">
                      {adulto.acudiente_nombre ? (
                        <div>
                          <div className="font-medium text-slate-800">
                            {adulto.acudiente_nombre}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <span className="text-[10px] bg-slate-100 px-1 rounded text-slate-600">
                              {adulto.acudiente_parentesco || 'Contacto'}
                            </span>
                            {adulto.acudiente_telefono && (
                              <a
                                href={`tel:${adulto.acudiente_telefono}`}
                                className="text-emerald-600 hover:underline flex items-center gap-0.5 font-mono"
                              >
                                <Phone className="h-3 w-3" />
                                {adulto.acudiente_telefono}
                              </a>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">No registrado</span>
                      )}
                    </td>

                    {/* Estado */}
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 text-[10px] font-bold rounded-full border ${
                          adulto.estado === 'ACTIVO'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {adulto.estado}
                      </span>
                    </td>

                    {/* Acciones */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {puedeEditar ? (
                          <button
                            onClick={() => handleAbrirEditar(adulto)}
                            className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                            title="Editar expediente"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleAbrirEditar(adulto)}
                            className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition"
                            title="Ver detalles"
                          >
                            <Eye className="h-4 w-4" />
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

      {/* Modal para Crear / Editar */}
      <AdultoMayorModal
        isOpen={modalAbierto}
        onClose={() => setModalAbierto(false)}
        onSuccess={cargarAdultos}
        adultoAEditar={adultoSeleccionado}
      />
    </div>
  );
};

export default AdultosMayoresPage;
