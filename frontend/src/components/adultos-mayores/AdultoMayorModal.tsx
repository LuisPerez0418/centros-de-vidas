import React, { useState, useEffect } from 'react';
import {
  AdultoMayor,
  CrearAdultoMayorDTO,
  ActualizarAdultoMayorDTO,
  TipoDocumento,
  EstadoAdultoMayor,
} from '../../types/adultoMayor.types';
import { createAdultoMayor, updateAdultoMayor } from '../../services/adultosMayores.service';
import {
  X,
  User,
  Phone,
  ShieldCheck,
  AlertCircle,
  Loader2,
  HeartPulse,
} from 'lucide-react';
import axios from 'axios';

interface AdultoMayorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  adultoAEditar?: AdultoMayor | null;
}

export const AdultoMayorModal: React.FC<AdultoMayorModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  adultoAEditar,
}) => {
  const isEditing = Boolean(adultoAEditar);

  // Estados del formulario
  const [tipoDocumento, setTipoDocumento] = useState<TipoDocumento>('CC');
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [sexo, setSexo] = useState('MASCULINO');
  const [grupoSanguineo, setGrupoSanguineo] = useState('O+');
  const [eps, setEps] = useState('');
  const [direccion, setDireccion] = useState('');
  const [telefonoContacto, setTelefonoContacto] = useState('');
  const [acudienteNombre, setAcudienteNombre] = useState('');
  const [acudienteTelefono, setAcudienteTelefono] = useState('');
  const [acudienteParentesco, setAcudienteParentesco] = useState('Hijo(a)');
  const [observaciones, setObservaciones] = useState('');
  const [estado, setEstado] = useState<EstadoAdultoMayor>('ACTIVO');
  const [consentimientoDatos, setConsentimientoDatos] = useState(true);

  // Estados de control y feedback
  const [cargando, setCargando] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);

  // Cargar datos si estamos en modo edición o limpiar si es nuevo
  useEffect(() => {
    if (adultoAEditar) {
      setTipoDocumento(adultoAEditar.tipo_documento || 'CC');
      setNumeroDocumento(adultoAEditar.numero_documento || '');
      setNombres(adultoAEditar.nombres || '');
      setApellidos(adultoAEditar.apellidos || '');
      // Formatear fecha para el input type="date" (YYYY-MM-DD)
      const fecha = adultoAEditar.fecha_nacimiento
        ? new Date(adultoAEditar.fecha_nacimiento).toISOString().split('T')[0]
        : '';
      setFechaNacimiento(fecha);
      setSexo(adultoAEditar.sexo || 'MASCULINO');
      setGrupoSanguineo(adultoAEditar.grupo_sanguineo || 'O+');
      setEps(adultoAEditar.eps || '');
      setDireccion(adultoAEditar.direccion || '');
      setTelefonoContacto(adultoAEditar.telefono_contacto || '');
      setAcudienteNombre(adultoAEditar.acudiente_nombre || '');
      setAcudienteTelefono(adultoAEditar.acudiente_telefono || '');
      setAcudienteParentesco(adultoAEditar.acudiente_parentesco || 'Hijo(a)');
      setObservaciones(adultoAEditar.observaciones_generales || '');
      setEstado(adultoAEditar.estado || 'ACTIVO');
      setConsentimientoDatos(true);
      setErrorServidor(null);
    } else {
      // Limpiar formulario para nuevo registro
      setTipoDocumento('CC');
      setNumeroDocumento('');
      setNombres('');
      setApellidos('');
      setFechaNacimiento('');
      setSexo('MASCULINO');
      setGrupoSanguineo('O+');
      setEps('');
      setDireccion('');
      setTelefonoContacto('');
      setAcudienteNombre('');
      setAcudienteTelefono('');
      setAcudienteParentesco('Hijo(a)');
      setObservaciones('');
      setEstado('ACTIVO');
      setConsentimientoDatos(true);
      setErrorServidor(null);
    }
  }, [adultoAEditar, isOpen]);

  // Cálculo reactivo de edad en años para validación visual
  const calcularEdad = (fecha: string) => {
    if (!fecha) return null;
    const nacimiento = new Date(fecha);
    const hoy = new Date();
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const m = hoy.getMonth() - nacimiento.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) {
      edad--;
    }
    return edad > 0 && edad < 130 ? edad : null;
  };

  const edadActual = calcularEdad(fechaNacimiento);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorServidor(null);

    if (!consentimientoDatos) {
      setErrorServidor(
        'Debe autorizar el consentimiento de tratamiento de datos (Habeas Data) para registrar al adulto mayor.'
      );
      return;
    }

    try {
      setCargando(true);

      if (isEditing && adultoAEditar) {
        const payload: ActualizarAdultoMayorDTO = {
          tipo_documento: tipoDocumento,
          numero_documento: numeroDocumento.trim(),
          nombres: nombres.trim(),
          apellidos: apellidos.trim(),
          fecha_nacimiento: fechaNacimiento,
          sexo,
          grupo_sanguineo: grupoSanguineo,
          eps: eps.trim() || undefined,
          direccion: direccion.trim() || undefined,
          telefono_contacto: telefonoContacto.trim() || undefined,
          acudiente_nombre: acudienteNombre.trim() || undefined,
          acudiente_telefono: acudienteTelefono.trim() || undefined,
          acudiente_parentesco: acudienteParentesco || undefined,
          observaciones_generales: observaciones.trim() || undefined,
          estado,
          consentimiento_datos: consentimientoDatos,
        };

        await updateAdultoMayor(adultoAEditar.id, payload);
      } else {
        const payload: CrearAdultoMayorDTO = {
          tipo_documento: tipoDocumento,
          numero_documento: numeroDocumento.trim(),
          nombres: nombres.trim(),
          apellidos: apellidos.trim(),
          fecha_nacimiento: fechaNacimiento,
          sexo,
          grupo_sanguineo: grupoSanguineo,
          eps: eps.trim() || undefined,
          direccion: direccion.trim() || undefined,
          telefono_contacto: telefonoContacto.trim() || undefined,
          acudiente_nombre: acudienteNombre.trim() || undefined,
          acudiente_telefono: acudienteTelefono.trim() || undefined,
          acudiente_parentesco: acudienteParentesco || undefined,
          observaciones_generales: observaciones.trim() || undefined,
          consentimiento_datos: consentimientoDatos,
        };

        await createAdultoMayor(payload);
      }

      onSuccess();
      onClose();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response) {
        if (err.response.status === 409) {
          setErrorServidor(
            `Conflicto: Ya existe un adulto mayor registrado con el documento ${numeroDocumento} en este Centro de Vida.`
          );
        } else {
          setErrorServidor(err.response.data.message || 'Error al guardar los datos del adulto mayor.');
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
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Cabecera del Modal */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                {isEditing ? 'Editar Adulto Mayor' : 'Nuevo Registro de Adulto Mayor'}
              </h2>
              <p className="text-xs text-slate-400">
                {isEditing
                  ? `Actualizando expediente de ${adultoAEditar?.nombres} ${adultoAEditar?.apellidos}`
                  : 'Ficha de ingreso institucional y datos demográficos para Centro de Vida'}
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

        {/* Alerta de Error en caso de 409 u otro */}
        {errorServidor && (
          <div className="m-6 mb-0 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-rose-800 text-xs">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block">No se pudo completar el registro:</span>
              <span>{errorServidor}</span>
            </div>
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* SECCIÓN 1: Identificación y Documento */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              1. Documento de Identidad
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tipo de Documento *
                </label>
                <select
                  value={tipoDocumento}
                  onChange={(e) => setTipoDocumento(e.target.value as TipoDocumento)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                >
                  <option value="CC">Cédula de Ciudadanía (CC)</option>
                  <option value="CE">Cédula de Extranjería (CE)</option>
                  <option value="PEP">Permiso Especial (PEP)</option>
                  <option value="PPT">Protección Temporal (PPT)</option>
                  <option value="PA">Pasaporte (PA)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Número de Documento *
                </label>
                <input
                  type="text"
                  value={numeroDocumento}
                  onChange={(e) => setNumeroDocumento(e.target.value)}
                  placeholder="Ej. 1000000001"
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                />
              </div>
            </div>
          </div>

          {/* SECCIÓN 2: Datos Personales */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
              <User className="h-4 w-4 text-emerald-600" />
              2. Datos Personales
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nombres Completos *
                </label>
                <input
                  type="text"
                  value={nombres}
                  onChange={(e) => setNombres(e.target.value)}
                  placeholder="Ej. Pedro Antonio"
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Apellidos Completos *
                </label>
                <input
                  type="text"
                  value={apellidos}
                  onChange={(e) => setApellidos(e.target.value)}
                  placeholder="Ej. Gómez Restrepo"
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Fecha de Nacimiento *
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={fechaNacimiento}
                    onChange={(e) => setFechaNacimiento(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  {edadActual !== null && (
                    <span className="inline-block mt-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      🎂 Edad calculada: {edadActual} años
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sexo *</label>
                  <select
                    value={sexo}
                    onChange={(e) => setSexo(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="MASCULINO">Masculino</option>
                    <option value="FEMENINO">Femenino</option>
                    <option value="OTRO">Otro</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    G. Sanguíneo
                  </label>
                  <select
                    value={grupoSanguineo}
                    onChange={(e) => setGrupoSanguineo(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                  >
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* SECCIÓN 3: Contacto y Residencia */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
              <Phone className="h-4 w-4 text-emerald-600" />
              3. Residencia y Contacto
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dirección de Residencia
                </label>
                <input
                  type="text"
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  placeholder="Calle 10 # 20 - 30 Barrio Central"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Teléfono de Contacto
                </label>
                <input
                  type="text"
                  value={telefonoContacto}
                  onChange={(e) => setTelefonoContacto(e.target.value)}
                  placeholder="Ej. 300 123 4567"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                />
              </div>
            </div>
          </div>

          {/* SECCIÓN 4: Acudiente y Contacto de Emergencia */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
              <User className="h-4 w-4 text-emerald-600" />
              4. Acudiente o Responsable de Contacto
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nombre del Acudiente
                </label>
                <input
                  type="text"
                  value={acudienteNombre}
                  onChange={(e) => setAcudienteNombre(e.target.value)}
                  placeholder="Nombre y Apellidos"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Teléfono del Acudiente
                </label>
                <input
                  type="text"
                  value={acudienteTelefono}
                  onChange={(e) => setAcudienteTelefono(e.target.value)}
                  placeholder="Ej. 310 987 6543"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Parentesco</label>
                <select
                  value={acudienteParentesco}
                  onChange={(e) => setAcudienteParentesco(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value="Hijo(a)">Hijo(a)</option>
                  <option value="Cónyuge">Cónyuge</option>
                  <option value="Hermano(a)">Hermano(a)</option>
                  <option value="Sobrino(a)">Sobrino(a)</option>
                  <option value="Nieto(a)">Nieto(a)</option>
                  <option value="Vecino(a)/Amigo(a)">Vecino(a) / Amigo(a)</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>
            </div>
          </div>

          {/* SECCIÓN 5: Salud y Observaciones */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
              <HeartPulse className="h-4 w-4 text-emerald-600" />
              5. Salud y Afiliación
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  EPS de Afiliación
                </label>
                <input
                  type="text"
                  value={eps}
                  onChange={(e) => setEps(e.target.value)}
                  placeholder="Ej. Sura, Nueva EPS, Sanitas, Savia Salud"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              {isEditing && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Estado en el Centro
                  </label>
                  <select
                    value={estado}
                    onChange={(e) => setEstado(e.target.value as EstadoAdultoMayor)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="ACTIVO">ACTIVO</option>
                    <option value="INACTIVO">INACTIVO</option>
                    <option value="RETIRADO">RETIRADO</option>
                    <option value="FALLECIDO">FALLECIDO</option>
                  </select>
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Observaciones Generales o Antecedentes Médicos
                </label>
                <textarea
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  rows={2}
                  placeholder="Observaciones de ingreso, alergias, movilidad reducida o requerimientos especiales..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* SECCIÓN 6: Habeas Data y Consentimiento Legal */}
          <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="consentimiento"
                checked={consentimientoDatos}
                onChange={(e) => setConsentimientoDatos(e.target.checked)}
                className="mt-1 h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-slate-300 rounded"
              />
              <label htmlFor="consentimiento" className="text-xs text-slate-700 leading-relaxed">
                <strong className="text-slate-900 block font-semibold">
                  Consentimiento de Tratamiento de Datos (Ley 1581 de 2012 / Habeas Data) *
                </strong>
                El adulto mayor o su acudiente legal debidamente facultado autoriza expresamente la
                recolección, almacenamiento y uso de sus datos personales y clínicos con fines
                estrictamente asistenciales y de seguimiento dentro del Centro de Vida.
              </label>
            </div>
          </div>

          {/* Botones de Acción */}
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
                <span>{isEditing ? 'Guardar Cambios' : 'Registrar Beneficiario'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdultoMayorModal;
