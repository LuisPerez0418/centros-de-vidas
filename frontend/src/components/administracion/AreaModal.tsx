import React, { useState, useEffect } from 'react';
import { AreaAtencion, CrearAreaDTO, ActualizarAreaDTO } from '../../types/administracion.types';
import { createArea, updateArea } from '../../services/areas.service';
import { X, Layers, AlertCircle, Loader2 } from 'lucide-react';
import axios from 'axios';

interface AreaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  areaAEditar?: AreaAtencion | null;
}

export const AreaModal: React.FC<AreaModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  areaAEditar,
}) => {
  const isEditing = Boolean(areaAEditar);

  const [nombre, setNombre] = useState('');
  const [codigo, setCodigo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [obligatoria, setObligatoria] = useState(true);
  const [activa, setActiva] = useState(true);

  const [cargando, setCargando] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);

  useEffect(() => {
    if (areaAEditar) {
      setNombre(areaAEditar.nombre || '');
      setCodigo(areaAEditar.codigo || '');
      setDescripcion(areaAEditar.descripcion || '');
      setObligatoria(areaAEditar.obligatoria_por_defecto ?? true);
      setActiva(areaAEditar.activa ?? true);
      setErrorServidor(null);
    } else {
      setNombre('');
      setCodigo('');
      setDescripcion('');
      setObligatoria(true);
      setActiva(true);
      setErrorServidor(null);
    }
  }, [areaAEditar, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorServidor(null);

    const nombreLimpio = nombre.trim();
    if (!nombreLimpio) {
      setErrorServidor('El nombre del área de atención es obligatorio.');
      return;
    }

    try {
      setCargando(true);

      if (isEditing && areaAEditar) {
        const payload: ActualizarAreaDTO = {
          nombre: nombreLimpio,
          codigo: codigo.trim() || undefined,
          descripcion: descripcion.trim() || undefined,
          obligatoria_por_defecto: obligatoria,
          activa,
        };
        await updateArea(areaAEditar.id, payload);
      } else {
        const payload: CrearAreaDTO = {
          nombre: nombreLimpio,
          codigo: codigo.trim() || undefined,
          descripcion: descripcion.trim() || undefined,
          obligatoria_por_defecto: obligatoria,
        };
        await createArea(payload);
      }

      onSuccess();
      onClose();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response) {
        if (err.response.status === 409) {
          setErrorServidor(
            `Conflicto: Ya existe un área de atención llamada "${nombreLimpio}" en este Centro de Vida.`
          );
        } else {
          setErrorServidor(err.response.data.message || 'Error al guardar el área de atención.');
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
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Cabecera */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {isEditing ? 'Editar Área de Atención' : 'Nueva Área de Atención'}
              </h2>
              <p className="text-xs text-slate-400">
                Catálogo de servicios y especialidades clínicas del Centro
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

        {/* Alerta de Error */}
        {errorServidor && (
          <div className="m-6 mb-0 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-rose-800 text-xs">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorServidor}</span>
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nombre de la Especialidad / Área *
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Fisioterapia, Gerontología, Terapia Ocupacional"
              required
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Código Interno (Opcional)
            </label>
            <input
              type="text"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="Ej. FIS-01, GER-01"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono uppercase"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Descripción del Servicio
            </label>
            <textarea
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              rows={3}
              placeholder="Objetivos de atención, tipo de valoraciones y actividades que realiza..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <div className="flex items-center gap-2.5">
              <input
                type="checkbox"
                id="obligatoria"
                checked={obligatoria}
                onChange={(e) => setObligatoria(e.target.checked)}
                className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-slate-300 rounded"
              />
              <label htmlFor="obligatoria" className="text-xs text-slate-700 font-medium cursor-pointer">
                Obligatoria por defecto en los Planes Mensuales
              </label>
            </div>
            <p className="text-[11px] text-slate-500 pl-6.5 leading-tight">
              Si está activa, cada ciclo mensual exigirá valoración de esta área a todos los beneficiarios.
            </p>

            {isEditing && (
              <div className="flex items-center gap-2.5 pt-2 border-t border-slate-200">
                <input
                  type="checkbox"
                  id="activa"
                  checked={activa}
                  onChange={(e) => setActiva(e.target.checked)}
                  className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-slate-300 rounded"
                />
                <label htmlFor="activa" className="text-xs text-slate-700 font-semibold cursor-pointer">
                  Área Operativa Activa
                </label>
              </div>
            )}
          </div>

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
                <span>{isEditing ? 'Guardar Cambios' : 'Crear Área'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AreaModal;
