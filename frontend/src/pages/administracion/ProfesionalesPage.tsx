import React, { useState, useEffect, useMemo } from 'react';
import { UsuarioProfesional, AreaAtencion, RolUsuario } from '../../types/administracion.types';
import { getUsuarios, suspenderUsuario } from '../../services/usuarios.service';
import { getAreas } from '../../services/areas.service';
import { UsuarioModal } from '../../components/administracion/UsuarioModal';
import {
  UserCheck,
  Plus,
  Search,
  Filter,
  Edit2,
  ShieldAlert,
  AlertCircle,
  RefreshCw,
  UserX,
  CheckCircle2,
} from 'lucide-react';

export const ProfesionalesPage: React.FC = () => {
  const [usuarios, setUsuarios] = useState<UsuarioProfesional[]>([]);
  const [areas, setAreas] = useState<AreaAtencion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [terminoBusqueda, setTerminoBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState<string>('TODOS');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState<UsuarioProfesional | null>(null);

  // Estado para modal de confirmación de suspensión/reactivación
  const [usuarioASuspender, setUsuarioASuspender] = useState<UsuarioProfesional | null>(null);
  const [procesandoSuspension, setProcesandoSuspension] = useState(false);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      setError(null);
      const [listaUsuarios, listaAreas] = await Promise.all([
        getUsuarios(false), // Traer todos (activos e inactivos)
        getAreas(true),
      ]);
      setUsuarios(listaUsuarios);
      setAreas(listaAreas);
    } catch (err: any) {
      console.error('Error al cargar profesionales:', err);
      setError('No se pudo cargar el equipo de profesionales.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const usuariosFiltrados = useMemo(() => {
    const termino = terminoBusqueda.toLowerCase().trim();
    return usuarios.filter((u) => {
      const matchDoc = u.documento.toLowerCase().includes(termino);
      const matchNombre = u.nombre_completo.toLowerCase().includes(termino);
      const matchEmail = u.email.toLowerCase().includes(termino);
      const matchRol = filtroRol === 'TODOS' || u.rol === filtroRol;

      return (matchDoc || matchNombre || matchEmail) && matchRol;
    });
  }, [usuarios, terminoBusqueda, filtroRol]);

  const handleCrear = () => {
    setUsuarioSeleccionado(null);
    setModalAbierto(true);
  };

  const handleEditar = (u: UsuarioProfesional) => {
    setUsuarioSeleccionado(u);
    setModalAbierto(true);
  };

  const handleConfirmarSuspension = async () => {
    if (!usuarioASuspender) return;
    try {
      setProcesandoSuspension(true);
      const nuevoEstado = !usuarioASuspender.activo;
      await suspenderUsuario(usuarioASuspender.id, nuevoEstado);
      setUsuarioASuspender(null);
      await cargarDatos();
    } catch (err: any) {
      console.error('Error al alternar estado de usuario:', err);
      setError('No se pudo modificar el estado del usuario.');
    } finally {
      setProcesandoSuspension(false);
    }
  };

  const badgeRol: Record<RolUsuario, string> = {
    SUPER_ADMIN: 'bg-purple-100 text-purple-800 border-purple-200',
    ADMIN_CENTRO: 'bg-blue-100 text-blue-800 border-blue-200',
    COORDINADOR: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    PROFESIONAL: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    AUXILIAR: 'bg-amber-100 text-amber-800 border-amber-200',
    AUDITOR: 'bg-slate-100 text-slate-700 border-slate-300',
  };

  return (
    <div className="space-y-6">
      {/* 1. Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-xl">
            <UserCheck className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Gestión de Profesionales y Usuarios
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Equipo asistencial, cuentas de acceso y asignación de especialidades clínicas
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={cargarDatos}
            disabled={cargando}
            title="Recargar equipo"
            className="p-2.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
          >
            <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleCrear}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-sm transition"
          >
            <Plus className="h-4 w-4" />
            <span>Nuevo Colaborador</span>
          </button>
        </div>
      </div>

      {/* 2. Barra de Búsqueda y Filtros */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={terminoBusqueda}
            onChange={(e) => setTerminoBusqueda(e.target.value)}
            placeholder="Buscar por cédula, nombre o correo..."
            className="w-full pl-10 pr-4 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <Filter className="h-4 w-4 text-slate-400" />
          <span className="text-xs text-slate-500 font-medium">Rol:</span>
          <select
            value={filtroRol}
            onChange={(e) => setFiltroRol(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-medium text-slate-700"
          >
            <option value="TODOS">Todos los Roles</option>
            <option value="ADMIN_CENTRO">Directores (ADMIN_CENTRO)</option>
            <option value="COORDINADOR">Coordinadores</option>
            <option value="PROFESIONAL">Profesionales Clínicos</option>
            <option value="AUXILIAR">Auxiliares</option>
            <option value="AUDITOR">Auditores</option>
          </select>

          <div className="text-xs bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg font-semibold ml-auto md:ml-0">
            Total: {usuariosFiltrados.length}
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

      {/* 3. Tabla de Profesionales */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">Colaborador</th>
                <th className="py-3.5 px-4">Documento / TP</th>
                <th className="py-3.5 px-4">Rol en Sistema</th>
                <th className="py-3.5 px-4">Áreas Asignadas</th>
                <th className="py-3.5 px-4 text-center">Estado</th>
                <th className="py-3.5 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {cargando ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="py-4 px-4"><div className="h-4 bg-slate-200 rounded w-36 mb-1"></div><div className="h-3 bg-slate-100 rounded w-24"></div></td>
                    <td className="py-4 px-4"><div className="h-4 bg-slate-200 rounded w-28"></div></td>
                    <td className="py-4 px-4"><div className="h-5 bg-slate-200 rounded-full w-24"></div></td>
                    <td className="py-4 px-4"><div className="h-4 bg-slate-200 rounded w-32"></div></td>
                    <td className="py-4 px-4 text-center"><div className="h-5 bg-slate-200 rounded-full w-14 mx-auto"></div></td>
                    <td className="py-4 px-4 text-right"><div className="h-6 bg-slate-200 rounded w-16 ml-auto"></div></td>
                  </tr>
                ))
              ) : usuariosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-4 text-center text-slate-500">
                    <div className="max-w-xs mx-auto space-y-3">
                      <div className="p-3 bg-slate-100 rounded-full w-fit mx-auto text-slate-400">
                        <UserCheck className="h-8 w-8" />
                      </div>
                      <p className="font-semibold text-slate-700 text-sm">
                        No se encontraron colaboradores
                      </p>
                      <p className="text-xs text-slate-400">
                        {terminoBusqueda
                          ? 'No hay colaboradores que coincidan con la búsqueda.'
                          : 'Aún no se han registrado profesionales en este Centro.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                usuariosFiltrados.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 transition">
                    {/* Colaborador */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{u.nombre_completo}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{u.email}</div>
                    </td>

                    {/* Documento y Tarjeta Profesional */}
                    <td className="py-3.5 px-4 font-mono">
                      <span className="font-semibold text-slate-900">{u.documento}</span>
                      {u.tarjeta_profesional ? (
                        <div className="text-[10px] text-slate-500">TP: {u.tarjeta_profesional}</div>
                      ) : (
                        <div className="text-[10px] text-slate-400 italic">Sin TP</div>
                      )}
                    </td>

                    {/* Rol */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 text-[10px] font-bold rounded-full border ${
                          badgeRol[u.rol] || 'bg-slate-100 text-slate-800 border-slate-200'
                        }`}
                      >
                        {u.rol.replace('_', ' ')}
                      </span>
                    </td>

                    {/* Áreas Asignadas */}
                    <td className="py-3.5 px-4">
                      {u.areas_asignadas && u.areas_asignadas.length > 0 ? (
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {u.areas_asignadas.map((a) => (
                            <span
                              key={a.id}
                              className="text-[10px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 py-0.2 rounded"
                            >
                              {a.nombre}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">Sin áreas asignadas</span>
                      )}
                    </td>

                    {/* Estado */}
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 text-[10px] font-bold rounded-full border ${
                          u.activo
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {u.activo ? 'ACTIVO' : 'SUSPENDIDO'}
                      </span>
                    </td>

                    {/* Acciones */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => handleEditar(u)}
                          className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                          title="Editar profesional"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>

                        <button
                          onClick={() => setUsuarioASuspender(u)}
                          className={`p-1.5 rounded-lg transition ${
                            u.activo
                              ? 'text-slate-500 hover:text-rose-600 hover:bg-rose-50'
                              : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
                          }`}
                          title={u.activo ? 'Suspender acceso' : 'Reactivar acceso'}
                        >
                          {u.activo ? <UserX className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Crear/Editar Usuario */}
      <UsuarioModal
        isOpen={modalAbierto}
        onClose={() => setModalAbierto(false)}
        onSuccess={cargarDatos}
        usuarioAEditar={usuarioSeleccionado}
        catalogoAreas={areas}
      />

      {/* Diálogo de Confirmación para Suspender / Reactivar (Soft Delete) */}
      {usuarioASuspender && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 text-slate-900">
              <div
                className={`p-3 rounded-full ${
                  usuarioASuspender.activo
                    ? 'bg-rose-100 text-rose-600'
                    : 'bg-emerald-100 text-emerald-600'
                }`}
              >
                <ShieldAlert className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-bold text-base">
                  {usuarioASuspender.activo ? '¿Suspender Colaborador?' : '¿Reactivar Colaborador?'}
                </h3>
                <p className="text-xs text-slate-500">Confirmación de control de acceso institucional</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {usuarioASuspender.activo ? (
                <>
                  El usuario <strong>{usuarioASuspender.nombre_completo}</strong> perderá el acceso
                  inmediato al sistema. Las valoraciones y registros previos que haya realizado se
                  mantendrán intactos para cumplimiento legal y auditoría.
                </>
              ) : (
                <>
                  Se restablecerá el acceso al sistema para{' '}
                  <strong>{usuarioASuspender.nombre_completo}</strong> con sus credenciales y áreas
                  habituales.
                </>
              )}
            </p>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setUsuarioASuspender(null)}
                disabled={procesandoSuspension}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarSuspension}
                disabled={procesandoSuspension}
                className={`px-4 py-2 text-xs font-semibold text-white rounded-lg transition shadow-sm ${
                  usuarioASuspender.activo
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {procesandoSuspension
                  ? 'Procesando...'
                  : usuarioASuspender.activo
                  ? 'Confirmar Suspensión'
                  : 'Reactivar Acceso'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfesionalesPage;
