import React, { useState, useEffect } from 'react';
import {
  UsuarioProfesional,
  CrearUsuarioDTO,
  ActualizarUsuarioDTO,
  RolUsuario,
  AreaAtencion,
} from '../../types/administracion.types';
import { createUsuario, updateUsuario } from '../../services/usuarios.service';
import {
  X,
  UserCheck,
  AlertCircle,
  Loader2,
  CheckCircle,
  Copy,
  Check,
} from 'lucide-react';
import axios from 'axios';

interface UsuarioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  usuarioAEditar?: UsuarioProfesional | null;
  catalogoAreas: AreaAtencion[];
}

export const UsuarioModal: React.FC<UsuarioModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  usuarioAEditar,
  catalogoAreas,
}) => {
  const isEditing = Boolean(usuarioAEditar);

  const [nombreCompleto, setNombreCompleto] = useState('');
  const [email, setEmail] = useState('');
  const [documento, setDocumento] = useState('');
  const [tarjetaProfesional, setTarjetaProfesional] = useState('');
  const [rol, setRol] = useState<RolUsuario>('PROFESIONAL');
  const [passwordTemporal, setPasswordTemporal] = useState('');
  const [areasSeleccionadas, setAreasSeleccionadas] = useState<string[]>([]);

  const [cargando, setCargando] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);

  // Pantalla de éxito con credenciales temporales generadas
  const [credencialesCreadas, setCredencialesCreadas] = useState<{
    nombre: string;
    documento: string;
    clave: string;
    rol: string;
  } | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (usuarioAEditar) {
      setNombreCompleto(usuarioAEditar.nombre_completo || '');
      setEmail(usuarioAEditar.email || '');
      setDocumento(usuarioAEditar.documento || '');
      setTarjetaProfesional(usuarioAEditar.tarjeta_profesional || '');
      setRol(usuarioAEditar.rol || 'PROFESIONAL');
      setPasswordTemporal('');
      setAreasSeleccionadas(usuarioAEditar.areas_asignadas?.map((a) => a.id) || []);
      setErrorServidor(null);
      setCredencialesCreadas(null);
    } else {
      setNombreCompleto('');
      setEmail('');
      setDocumento('');
      setTarjetaProfesional('');
      setRol('PROFESIONAL');
      setPasswordTemporal('');
      setAreasSeleccionadas([]);
      setErrorServidor(null);
      setCredencialesCreadas(null);
    }
  }, [usuarioAEditar, isOpen]);

  if (!isOpen) return null;

  const toggleArea = (areaId: string) => {
    setAreasSeleccionadas((prev) =>
      prev.includes(areaId) ? prev.filter((id) => id !== areaId) : [...prev, areaId]
    );
  };

  const handleCopiarCredenciales = () => {
    if (!credencialesCreadas) return;
    const texto = `Credenciales de Acceso - Centro de Vida\nUsuario / Documento: ${credencialesCreadas.documento}\nContraseña Temporal: ${credencialesCreadas.clave}\nRol: ${credencialesCreadas.rol}`;
    navigator.clipboard.writeText(texto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorServidor(null);

    const docLimpio = documento.trim();
    const emailLimpio = email.trim();
    const nombreLimpio = nombreCompleto.trim();

    if (!docLimpio || !emailLimpio || !nombreLimpio) {
      setErrorServidor('Los campos nombre, correo y documento son obligatorios.');
      return;
    }

    try {
      setCargando(true);

      if (isEditing && usuarioAEditar) {
        const payload: ActualizarUsuarioDTO = {
          nombre_completo: nombreLimpio,
          email: emailLimpio,
          documento: docLimpio,
          tarjeta_profesional: tarjetaProfesional.trim() || undefined,
          rol,
          areas_ids: areasSeleccionadas,
        };
        await updateUsuario(usuarioAEditar.id, payload);
        onSuccess();
        onClose();
      } else {
        const claveAsignada = passwordTemporal.trim() || docLimpio;
        const payload: CrearUsuarioDTO = {
          nombre_completo: nombreLimpio,
          email: emailLimpio,
          documento: docLimpio,
          password_temporal: claveAsignada,
          tarjeta_profesional: tarjetaProfesional.trim() || undefined,
          rol,
          areas_ids: areasSeleccionadas,
        };
        await createUsuario(payload);
        onSuccess();
        // Mostrar credenciales para entrega al usuario antes de cerrar
        setCredencialesCreadas({
          nombre: nombreLimpio,
          documento: docLimpio,
          clave: claveAsignada,
          rol,
        });
      }
    } catch (err) {
      if (axios.isAxiosError(err) && err.response) {
        if (err.response.status === 409) {
          setErrorServidor(
            err.response.data.message ||
              'Conflicto: Ya existe un usuario con este documento o correo electrónico en el Centro.'
          );
        } else {
          setErrorServidor(err.response.data.message || 'Error al guardar los datos del usuario.');
        }
      } else {
        setErrorServidor('Error inesperado de comunicación con el servidor.');
      }
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Cabecera */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {credencialesCreadas
                  ? 'Usuario Creado Exitosamente'
                  : isEditing
                  ? 'Editar Colaborador / Profesional'
                  : 'Nuevo Profesional o Administrador'}
              </h2>
              <p className="text-xs text-slate-400">
                Gestión de cuentas de acceso, roles y especialidades asignadas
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

        {/* Vista Alternativa: Credenciales creadas listas para copiar */}
        {credencialesCreadas ? (
          <div className="p-8 space-y-6 text-center">
            <div className="p-4 bg-emerald-50 text-emerald-700 rounded-full w-fit mx-auto border border-emerald-200">
              <CheckCircle className="h-10 w-10" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                ¡{credencialesCreadas.nombre} registrado con éxito!
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                El usuario ya puede ingresar al sistema. Entrega estas credenciales de acceso inicial:
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left max-w-md mx-auto space-y-2 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-slate-200">
                <span className="text-slate-500">Documento / Usuario:</span>
                <span className="font-mono font-bold text-slate-900">
                  {credencialesCreadas.documento}
                </span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200">
                <span className="text-slate-500">Contraseña Temporal:</span>
                <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  {credencialesCreadas.clave}
                </span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-500">Rol Asignado:</span>
                <span className="font-semibold text-slate-800">{credencialesCreadas.rol}</span>
              </div>
            </div>

            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={handleCopiarCredenciales}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition shadow-sm"
              >
                {copiado ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                <span>{copiado ? '¡Copiado al portapapeles!' : 'Copiar Credenciales'}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-sm"
              >
                Finalizar y Cerrar
              </button>
            </div>
          </div>
        ) : (
          /* Formulario Habitual */
          <>
            {errorServidor && (
              <div className="m-6 mb-0 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-rose-800 text-xs">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{errorServidor}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nombre Completo del Colaborador *
                  </label>
                  <input
                    type="text"
                    value={nombreCompleto}
                    onChange={(e) => setNombreCompleto(e.target.value)}
                    placeholder="Ej. Dr. Andrés Felipe Castro"
                    required
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cédula / Documento de Identidad *
                  </label>
                  <input
                    type="text"
                    value={documento}
                    onChange={(e) => setDocumento(e.target.value)}
                    placeholder="Ej. 1020304050"
                    required
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Correo Electrónico Institucional *
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="profesional@centrovida.org.co"
                    required
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Rol en la Institución *
                  </label>
                  <select
                    value={rol}
                    onChange={(e) => setRol(e.target.value as RolUsuario)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-medium"
                  >
                    <option value="PROFESIONAL">PROFESIONAL (Médico, Psicol, etc.)</option>
                    <option value="COORDINADOR">COORDINADOR (Seguimiento operativo)</option>
                    <option value="ADMIN_CENTRO">ADMIN_CENTRO (Director de Sede)</option>
                    <option value="AUXILIAR">AUXILIAR (Apoyo y registro)</option>
                    <option value="AUDITOR">AUDITOR (Solo lectura)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tarjeta / Registro Profesional
                  </label>
                  <input
                    type="text"
                    value={tarjetaProfesional}
                    onChange={(e) => setTarjetaProfesional(e.target.value)}
                    placeholder="Ej. TP-12345-MED"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                  />
                </div>

                {!isEditing && (
                  <div className="sm:col-span-2 p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Contraseña Temporal (Opcional)
                    </label>
                    <input
                      type="text"
                      value={passwordTemporal}
                      onChange={(e) => setPasswordTemporal(e.target.value)}
                      placeholder="Dejar en blanco para asignar el número de cédula automáticamente"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                    />
                    <p className="text-[11px] text-slate-500">
                      💡 El colaborador podrá actualizar su clave tras su primer ingreso en el sistema.
                    </p>
                  </div>
                )}
              </div>

              {/* Asignación de Áreas de Atención */}
              <div className="pt-4 border-t border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Áreas de Atención Asignadas ({areasSeleccionadas.length})
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Determina qué valoraciones puede diligenciar
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                  {catalogoAreas.map((area) => {
                    const isChecked = areasSeleccionadas.includes(area.id);
                    return (
                      <label
                        key={area.id}
                        onClick={() => toggleArea(area.id)}
                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition select-none ${
                          isChecked
                            ? 'border-emerald-300 bg-emerald-50/70 text-slate-900 font-semibold'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}} // Manejado por onClick del contenedor
                          className="mt-0.5 h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-slate-300 rounded pointer-events-none"
                        />
                        <div>
                          <span>{area.nombre}</span>
                          {area.codigo && (
                            <span className="block text-[10px] text-slate-400 font-mono font-normal">
                              {area.codigo}
                            </span>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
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
                  disabled={cargando}
                  className="flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition disabled:opacity-60"
                >
                  {cargando ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <span>{isEditing ? 'Guardar Cambios' : 'Crear Colaborador'}</span>
                  )}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default UsuarioModal;
