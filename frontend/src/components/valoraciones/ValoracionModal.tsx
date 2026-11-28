import React, { useState, useEffect, useMemo } from 'react';
import { ValoracionClinica } from '../../types/valoracion.types';
import { AdultoMayor } from '../../types/adultoMayor.types';
import { AreaAtencion } from '../../types/administracion.types';
import { PeriodoMensual } from '../../types/seguimiento.types';
import {
  guardarBorradorValoracion,
  finalizarValoracion,
} from '../../services/valoraciones.service';
import { obtenerPlantillaPorArea } from '../../config/valoracionTemplates';
import {
  X,
  ClipboardList,
  Save,
  Lock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldAlert,
  UserCheck,
  Calendar,
} from 'lucide-react';
import axios from 'axios';

interface ValoracionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  adulto: AdultoMayor | null;
  area: AreaAtencion | null;
  periodo: PeriodoMensual | null;
  valoracionExistente?: ValoracionClinica | null;
  puedeEditarArea: boolean;
}

export const ValoracionModal: React.FC<ValoracionModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  adulto,
  area,
  periodo,
  valoracionExistente,
  puedeEditarArea,
}) => {
  const plantilla = useMemo(
    () => obtenerPlantillaPorArea(area?.nombre, area?.codigo),
    [area]
  );

  const esFinalizada = valoracionExistente?.estado === 'FINALIZADA';
  const periodoCerrado = periodo?.estado === 'CERRADO';
  const soloLectura = esFinalizada || periodoCerrado || !puedeEditarArea;

  const [datosClinicos, setDatosClinicos] = useState<Record<string, string>>({});
  const [diagnostico, setDiagnostico] = useState('');
  const [recomendaciones, setRecomendaciones] = useState('');

  const [guardando, setGuardando] = useState(false);
  const [finalizando, setFinalizando] = useState(false);
  const [confirmandoFinalizar, setConfirmandoFinalizar] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [mensajeGuardado, setMensajeGuardado] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const iniciales: Record<string, string> = {};
    const origen = (valoracionExistente?.datos_clinicos || {}) as Record<string, unknown>;

    for (const campo of plantilla.campos) {
      const val = origen[campo.key];
      iniciales[campo.key] = val !== undefined && val !== null ? String(val) : '';
    }

    setDatosClinicos(iniciales);
    setDiagnostico(valoracionExistente?.diagnostico || '');
    setRecomendaciones(valoracionExistente?.recomendaciones || '');
    setErrorServidor(null);
    setMensajeGuardado(null);
    setConfirmandoFinalizar(false);
  }, [isOpen, valoracionExistente, plantilla]);

  if (!isOpen || !adulto || !area || !periodo) return null;

  const handleCampoChange = (key: string, value: string) => {
    setDatosClinicos((prev) => {
      const next = { ...prev, [key]: value };

      // Autocalcular IMC en plantilla de Nutrición si peso_kg y talla_cm son válidos
      if (plantilla.id === 'NUTRICION' && (key === 'peso_kg' || key === 'talla_cm')) {
        const peso = parseFloat(next.peso_kg || '');
        const tallaCm = parseFloat(next.talla_cm || '');
        if (!isNaN(peso) && !isNaN(tallaCm) && peso > 0 && tallaCm > 50) {
          const tallaM = tallaCm / 100;
          next.imc = (peso / (tallaM * tallaM)).toFixed(1);
        }
      }

      return next;
    });
  };

  const construirPayloadDatosClinicos = (): Record<string, unknown> => {
    const limpio: Record<string, unknown> = {};
    for (const campo of plantilla.campos) {
      const raw = (datosClinicos[campo.key] || '').trim();
      if (raw === '') continue;
      if (campo.type === 'number') {
        const num = Number(raw);
        limpio[campo.key] = isNaN(num) ? raw : num;
      } else {
        limpio[campo.key] = raw;
      }
    }
    return limpio;
  };

  const handleGuardarBorrador = async (e?: React.FormEvent): Promise<ValoracionClinica | null> => {
    if (e) e.preventDefault();
    setErrorServidor(null);
    setMensajeGuardado(null);

    const payloadJson = construirPayloadDatosClinicos();
    if (Object.keys(payloadJson).length === 0 && !diagnostico.trim()) {
      setErrorServidor(
        'Diligencie al menos un campo clínico o el diagnóstico antes de guardar el borrador.'
      );
      return null;
    }

    try {
      setGuardando(true);
      const resultado = await guardarBorradorValoracion({
        adulto_mayor_id: adulto.id,
        area_atencion_id: area.id,
        periodo_mensual_id: periodo.id,
        datos_clinicos: payloadJson,
        diagnostico: diagnostico.trim() || undefined,
        recomendaciones: recomendaciones.trim() || undefined,
      });
      setMensajeGuardado('Borrador guardado correctamente en PostgreSQL.');
      onSuccess();
      return resultado;
    } catch (err) {
      if (axios.isAxiosError(err) && err.response) {
        setErrorServidor(
          err.response.data.message || 'No se pudo guardar el borrador de la valoración.'
        );
      } else {
        setErrorServidor('Error de comunicación con el servidor.');
      }
      return null;
    } finally {
      setGuardando(false);
    }
  };

  const handleConfirmarFinalizacion = async () => {
    setErrorServidor(null);
    try {
      setFinalizando(true);
      // 1. Primero garantizamos guardar el último borrador con los cambios actuales
      const borradorActual = await handleGuardarBorrador();
      if (!borradorActual) {
        setConfirmandoFinalizar(false);
        return;
      }

      // 2. Finalizar valoración (inmutable + completa PlanAtencion + AuditLog)
      await finalizarValoracion(borradorActual.id);
      setConfirmandoFinalizar(false);
      onSuccess();
      onClose();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response) {
        setErrorServidor(err.response.data.message || 'No se pudo finalizar la valoración.');
      } else {
        setErrorServidor('Error de conexión al finalizar la valoración.');
      }
      setConfirmandoFinalizar(false);
    } finally {
      setFinalizando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Cabecera */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold">{plantilla.titulo}</h2>
                <span className="text-[10px] font-mono bg-slate-800 text-emerald-300 px-2 py-0.5 rounded border border-slate-700">
                  {area.nombre}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {adulto.nombres} {adulto.apellidos} ({adulto.tipo_documento}{' '}
                {adulto.numero_documento}) • Período {periodo.nombre || periodo.anio_mes}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={guardando || finalizando}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Banners de Estado Clínico */}
        {esFinalizada && (
          <div className="mx-6 mt-5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-800">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-emerald-600 shrink-0" />
              <div>
                <strong className="font-bold">Valoración Finalizada e Inmutable</strong>
                {valoracionExistente?.profesional && (
                  <span className="block text-[11px] text-emerald-700">
                    Diligenciada por: {valoracionExistente.profesional.nombre_completo}
                    {valoracionExistente.profesional.tarjeta_profesional
                      ? ` (TP: ${valoracionExistente.profesional.tarjeta_profesional})`
                      : ''}
                  </span>
                )}
              </div>
            </div>
            {valoracionExistente?.fecha_finalizacion && (
              <span className="inline-flex items-center gap-1 text-[11px] font-mono bg-white px-2 py-1 rounded border border-emerald-200">
                <Calendar className="h-3.5 w-3.5" />
                {new Date(valoracionExistente.fecha_finalizacion).toLocaleString('es-CO')}
              </span>
            )}
          </div>
        )}

        {!esFinalizada && !puedeEditarArea && (
          <div className="mx-6 mt-5 p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-800">
            <UserCheck className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              <strong>Modo Solo Lectura:</strong> Tu perfil profesional no tiene asignada el área{' '}
              <strong>{area.nombre}</strong> para registrar o finalizar notas clínicas.
            </span>
          </div>
        )}

        {!esFinalizada && periodoCerrado && (
          <div className="mx-6 mt-5 p-3.5 bg-slate-100 border border-slate-300 rounded-xl flex items-start gap-2.5 text-xs text-slate-700">
            <Lock className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
            <span>
              El período <strong>{periodo.anio_mes}</strong> se encuentra <strong>CERRADO</strong>{' '}
              y no permite registrar ni modificar valoraciones.
            </span>
          </div>
        )}

        {errorServidor && (
          <div className="mx-6 mt-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-rose-800 text-xs">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorServidor}</span>
          </div>
        )}

        {mensajeGuardado && (
          <div className="mx-6 mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-emerald-800 text-xs font-medium">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{mensajeGuardado}</span>
          </div>
        )}

        {/* Formulario Dinámico JSONB */}
        <form
          onSubmit={handleGuardarBorrador}
          className="p-6 space-y-5 max-h-[70vh] overflow-y-auto"
        >
          <p className="text-xs text-slate-500">{plantilla.subtitulo}</p>

          {/* Campos Específicos del Área */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {plantilla.campos.map((campo) => (
              <div
                key={campo.key}
                className={campo.colSpan === 2 ? 'sm:col-span-2' : undefined}
              >
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {campo.label}
                </label>

                {campo.type === 'select' ? (
                  <select
                    value={datosClinicos[campo.key] || ''}
                    onChange={(e) => handleCampoChange(campo.key, e.target.value)}
                    disabled={soloLectura || guardando || finalizando}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-600"
                  >
                    <option value="">-- Seleccione una opción --</option>
                    {campo.options?.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : campo.type === 'textarea' ? (
                  <textarea
                    value={datosClinicos[campo.key] || ''}
                    onChange={(e) => handleCampoChange(campo.key, e.target.value)}
                    placeholder={campo.placeholder}
                    rows={3}
                    disabled={soloLectura || guardando || finalizando}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-600"
                  />
                ) : (
                  <input
                    type={campo.type === 'number' ? 'number' : 'text'}
                    step={campo.type === 'number' ? 'any' : undefined}
                    value={datosClinicos[campo.key] || ''}
                    onChange={(e) => handleCampoChange(campo.key, e.target.value)}
                    placeholder={campo.placeholder}
                    disabled={soloLectura || guardando || finalizando}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-600"
                  />
                )}
              </div>
            ))}
          </div>

          {/* Campos Clínicos Transversales: Diagnóstico y Recomendaciones */}
          <div className="pt-4 border-t border-slate-200 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Concepto Clínico / Diagnóstico del Área
              </label>
              <textarea
                value={diagnostico}
                onChange={(e) => setDiagnostico(e.target.value)}
                rows={2}
                placeholder="Resumen diagnóstico o impresión clínica del profesional..."
                disabled={soloLectura || guardando || finalizando}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Recomendaciones y Plan de Seguimiento
              </label>
              <textarea
                value={recomendaciones}
                onChange={(e) => setRecomendaciones(e.target.value)}
                rows={2}
                placeholder="Recomendaciones para cuidadores, equipo del centro o próxima valoración..."
                disabled={soloLectura || guardando || finalizando}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-600"
              />
            </div>
          </div>

          {/* Confirmación Inline para Finalizar (Inmutable) */}
          {confirmandoFinalizar && !soloLectura && (
            <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl space-y-3">
              <div className="flex items-start gap-2.5 text-amber-900 text-xs">
                <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-bold">
                    ¿Confirmar Finalización Definitiva de la Valoración?
                  </strong>
                  <p className="mt-0.5 leading-relaxed">
                    Una vez finalizada, esta historia clínica quedará <strong>inmutable</strong>,
                    marcará el área <strong>{area.nombre}</strong> como completada en el Plan
                    Mensual y generará registro en auditoría.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmandoFinalizar(false)}
                  disabled={finalizando}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition"
                >
                  Seguir editando
                </button>
                <button
                  type="button"
                  onClick={handleConfirmarFinalizacion}
                  disabled={finalizando}
                  className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition disabled:opacity-60"
                >
                  {finalizando ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Finalizando...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Sí, Finalizar y Bloquear</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Barra de Acciones */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={guardando || finalizando}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition"
            >
              {soloLectura ? 'Cerrar Expediente' : 'Cancelar'}
            </button>

            {!soloLectura && (
              <>
                <button
                  type="submit"
                  disabled={guardando || finalizando}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition disabled:opacity-60"
                >
                  {guardando ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      <span>Guardar Borrador</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmandoFinalizar(true)}
                  disabled={guardando || finalizando || confirmandoFinalizar}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Finalizar Valoración</span>
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default ValoracionModal;
