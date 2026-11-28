import React, { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import {
  CentroVidaDetallado,
  ResultadoOnboarding,
  getMiCentroDetallado,
  actualizarMiCentro,
  onboardingNuevoCentro,
} from '../../services/centrosVida.service';
import {
  Building2,
  Save,
  Plus,
  Users,
  UserCheck,
  Layers,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  X,
  ShieldCheck,
} from 'lucide-react';
import axios from 'axios';

export const CentrosVidaPage: React.FC = () => {
  const user = useAuthStore((state) => state.user);
  const updateCentroVidaInfo = useAuthStore((state) => state.updateCentroVidaInfo);
  const esSuperAdmin = user?.rol === 'SUPER_ADMIN';

  const [centro, setCentro] = useState<CentroVidaDetallado | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  // Campos de edición de Mi Centro
  const [nombre, setNombre] = useState('');
  const [municipio, setMunicipio] = useState('');
  const [departamento, setDepartamento] = useState('');
  const [direccion, setDireccion] = useState('');
  const [telefono, setTelefono] = useState('');
  const [emailContacto, setEmailContacto] = useState('');

  // Modal de Onboarding Multi-tenant (Solo SUPER_ADMIN)
  const [modalOnboarding, setModalOnboarding] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoNit, setNuevoNit] = useState('');
  const [nuevoMunicipio, setNuevoMunicipio] = useState('');
  const [nuevoDepartamento, setNuevoDepartamento] = useState('');
  const [nuevaDireccion, setNuevaDireccion] = useState('');
  const [nuevoTelefono, setNuevoTelefono] = useState('');
  const [nuevoEmail, setNuevoEmail] = useState('');
  const [adminNombre, setAdminNombre] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminDocumento, setAdminDocumento] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [creandoTenant, setCreandoTenant] = useState(false);
  const [errorOnboarding, setErrorOnboarding] = useState<string | null>(null);
  const [resultadoOnboarding, setResultadoOnboarding] = useState<ResultadoOnboarding | null>(null);

  const cargarMiCentro = useCallback(async () => {
    try {
      setCargando(true);
      setError(null);
      const data = await getMiCentroDetallado();
      setCentro(data);
      setNombre(data.nombre || '');
      setMunicipio(data.municipio || '');
      setDepartamento(data.departamento || '');
      setDireccion(data.direccion || '');
      setTelefono(data.telefono || '');
      setEmailContacto(data.email_contacto || '');
    } catch (err) {
      console.error('Error al cargar información del Centro de Vida:', err);
      setError('No se pudo cargar la información institucional del Centro de Vida.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarMiCentro();
  }, [cargarMiCentro]);

  const handleGuardarMiCentro = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setExito(null);

    try {
      setGuardando(true);
      const actualizado = await actualizarMiCentro({
        nombre: nombre.trim(),
        municipio: municipio.trim(),
        departamento: departamento.trim(),
        direccion: direccion.trim(),
        telefono: telefono.trim(),
        email_contacto: emailContacto.trim(),
      });
      updateCentroVidaInfo(actualizado.nombre, actualizado.nit);
      await cargarMiCentro();
      setExito('Información institucional actualizada y registrada en auditoría.');
      setTimeout(() => setExito(null), 4000);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response) {
        setError(err.response.data.message || 'No se pudo actualizar el Centro de Vida.');
      } else {
        setError('Error de conexión al guardar los datos.');
      }
    } finally {
      setGuardando(false);
    }
  };

  const limpiarModalOnboarding = () => {
    setNuevoNombre('');
    setNuevoNit('');
    setNuevoMunicipio('');
    setNuevoDepartamento('');
    setNuevaDireccion('');
    setNuevoTelefono('');
    setNuevoEmail('');
    setAdminNombre('');
    setAdminEmail('');
    setAdminDocumento('');
    setAdminPassword('');
    setErrorOnboarding(null);
    setResultadoOnboarding(null);
  };

  const handleCrearTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorOnboarding(null);

    try {
      setCreandoTenant(true);
      const res = await onboardingNuevoCentro({
        nombre: nuevoNombre.trim(),
        nit: nuevoNit.trim(),
        municipio: nuevoMunicipio.trim() || undefined,
        departamento: nuevoDepartamento.trim() || undefined,
        direccion: nuevaDireccion.trim() || undefined,
        telefono: nuevoTelefono.trim() || undefined,
        email_contacto: nuevoEmail.trim() || undefined,
        admin_nombre_completo: adminNombre.trim(),
        admin_email: adminEmail.trim(),
        admin_documento: adminDocumento.trim(),
        admin_password_temporal: adminPassword.trim() || undefined,
      });
      setAdminPassword('');
      setResultadoOnboarding(res);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response) {
        setErrorOnboarding(
          err.response.data.message || 'No se pudo registrar el nuevo Centro de Vida.'
        );
      } else {
        setErrorOnboarding('Error de comunicación con el servidor.');
      }
    } finally {
      setCreandoTenant(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-xl">
            <Building2 className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Sedes y Centros de Vida
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Configuración institucional del Centro activo y onboarding multi-tenant SaaS
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={cargarMiCentro}
            disabled={cargando}
            title="Recargar datos"
            className="p-2.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
          >
            <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
          </button>

          {esSuperAdmin && (
            <button
              onClick={() => {
                limpiarModalOnboarding();
                setModalOnboarding(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-sm transition"
            >
              <Plus className="h-4 w-4" />
              <span>Nuevo Centro (Tenant)</span>
            </button>
          )}
        </div>
      </div>

      {/* Alertas */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-rose-700 text-xs">
          <AlertCircle className="h-5 w-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {exito && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3 text-emerald-800 text-xs font-medium">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <span>{exito}</span>
        </div>
      )}

      {/* 2. Métricas Rápidas de Mi Centro */}
      {centro?._count && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Adultos Mayores</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {centro._count.adultos_mayores}
              </p>
            </div>
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
              <Users className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Equipo / Usuarios</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{centro._count.usuarios}</p>
            </div>
            <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
              <UserCheck className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Áreas Clínicas</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {centro._count.areas_atencion}
              </p>
            </div>
            <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
              <Layers className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Períodos</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {centro._count.periodos_mensuales}
              </p>
            </div>
            <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
              <Calendar className="h-5 w-5" />
            </div>
          </div>
        </div>
      )}

      {/* 3. Formulario de Datos Institucionales de Mi Centro */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Ficha Institucional del Centro Activo
            </h2>
            <p className="text-xs text-slate-500">
              NIT: <span className="font-mono font-bold text-slate-700">{centro?.nit || '—'}</span>
            </p>
          </div>

          {centro && (
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold rounded-full border ${
                centro.estado_suscripcion === 'ACTIVA'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Suscripción {centro.estado_suscripcion || 'ACTIVA'}
            </span>
          )}
        </div>

        {cargando ? (
          <div className="p-10 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
            <span>Cargando datos del Centro de Vida...</span>
          </div>
        ) : (
          <form onSubmit={handleGuardarMiCentro} className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nombre de la Institución *
                </label>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Municipio
                </label>
                <input
                  type="text"
                  value={municipio}
                  onChange={(e) => setMunicipio(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Departamento
                </label>
                <input
                  type="text"
                  value={departamento}
                  onChange={(e) => setDepartamento(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dirección Física
                </label>
                <input
                  type="text"
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Teléfono Institucional
                </label>
                <input
                  type="text"
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Correo de Contacto Institucional
                </label>
                <input
                  type="email"
                  value={emailContacto}
                  onChange={(e) => setEmailContacto(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-200">
              <button
                type="submit"
                disabled={guardando}
                className="flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition disabled:opacity-60"
              >
                {guardando ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>Guardar Datos del Centro</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Modal Onboarding Nuevo Centro de Vida (Exclusivo SUPER_ADMIN) */}
      {modalOnboarding && esSuperAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-fadeIn">
          <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold">Onboarding de Nuevo Centro de Vida</h2>
                  <p className="text-xs text-slate-400">
                    Crea la institución, 4 áreas base y el administrador inicial en una transacción
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  limpiarModalOnboarding();
                  setModalOnboarding(false);
                }}
                disabled={creandoTenant}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {resultadoOnboarding ? (
              <div className="p-8 text-center space-y-4">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-full w-fit mx-auto border border-emerald-200">
                  <CheckCircle2 className="h-10 w-10" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  ¡{resultadoOnboarding.centro_vida.nombre} creado exitosamente!
                </h3>
                <p className="text-xs text-slate-500">
                  Se configuraron <strong>{resultadoOnboarding.areas_creadas}</strong> áreas base y
                  el administrador inicial <strong>{resultadoOnboarding.admin_inicial.nombre_completo}</strong>{' '}
                  (Documento: <span className="font-mono">{resultadoOnboarding.admin_inicial.documento}</span>).
                </p>
                <button
                  type="button"
                  onClick={() => {
                    limpiarModalOnboarding();
                    setModalOnboarding(false);
                  }}
                  className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition"
                >
                  Finalizar
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleCrearTenant}
                className="p-6 space-y-5 max-h-[75vh] overflow-y-auto"
              >
                {errorOnboarding && (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-rose-800 text-xs">
                    <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{errorOnboarding}</span>
                  </div>
                )}

                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    1. Datos de la Institución (Tenant)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nombre del Centro *
                      </label>
                      <input
                        type="text"
                        value={nuevoNombre}
                        onChange={(e) => setNuevoNombre(e.target.value)}
                        required
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        NIT *
                      </label>
                      <input
                        type="text"
                        value={nuevoNit}
                        onChange={(e) => setNuevoNit(e.target.value)}
                        placeholder="Ej. 900987654-2"
                        required
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Municipio
                      </label>
                      <input
                        type="text"
                        value={nuevoMunicipio}
                        onChange={(e) => setNuevoMunicipio(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Departamento
                      </label>
                      <input
                        type="text"
                        value={nuevoDepartamento}
                        onChange={(e) => setNuevoDepartamento(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Dirección
                      </label>
                      <input
                        type="text"
                        value={nuevaDireccion}
                        onChange={(e) => setNuevaDireccion(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Teléfono / Correo
                      </label>
                      <input
                        type="text"
                        value={nuevoTelefono}
                        onChange={(e) => setNuevoTelefono(e.target.value)}
                        placeholder="Teléfono"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Email de Contacto del Centro
                      </label>
                      <input
                        type="email"
                        value={nuevoEmail}
                        onChange={(e) => setNuevoEmail(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-200">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    2. Administrador Inicial (ADMIN_CENTRO)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nombre Completo *
                      </label>
                      <input
                        type="text"
                        value={adminNombre}
                        onChange={(e) => setAdminNombre(e.target.value)}
                        required
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Documento (Login) *
                      </label>
                      <input
                        type="text"
                        value={adminDocumento}
                        onChange={(e) => setAdminDocumento(e.target.value)}
                        required
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Correo Electrónico *
                      </label>
                      <input
                        type="email"
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        required
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Contraseña Temporal (Opcional, mínimo 8 caracteres)
                      </label>
                      <input
                        type="password"
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        placeholder="Si se deja vacía, se asignará el documento"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      limpiarModalOnboarding();
                      setModalOnboarding(false);
                    }}
                    disabled={creandoTenant}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={creandoTenant}
                    className="flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition disabled:opacity-60"
                  >
                    {creandoTenant ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Creando Tenant...</span>
                      </>
                    ) : (
                      <span>Registrar Centro de Vida</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CentrosVidaPage;
