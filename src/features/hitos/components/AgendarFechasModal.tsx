import React, { useState, useEffect } from "react";
import { Modal, Button, Input } from "@/components/ui";
import {
  Calendar,
  Plus,
  Trash2,
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Lock,
} from "lucide-react";
import type {
  AgendarFechasHitoPayload,
  ApiErrorResponse,
  HitoAvance,
} from "../types/hito.types";

interface AgendarFechasModalProps {
  isOpen: boolean;
  onClose: () => void;
  hito?: HitoAvance | null;
  selectedBeneficiaries?: number[];
  onAgendar: (payload: AgendarFechasHitoPayload) => Promise<void>;
  onEditarFechas?: (payload: { id: number; fechas: string[] }) => Promise<void>;
  isLoading?: boolean;
}

export function AgendarFechasModal({
  isOpen,
  onClose,
  hito,
  selectedBeneficiaries = [],
  onAgendar,
  onEditarFechas,
  isLoading,
}: AgendarFechasModalProps) {
  const today = new Date().toISOString().split("T")[0];
  const [fechas, setFechas] = useState<string[]>([today]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [indicesRepetidos, setIndicesRepetidos] = useState<number[]>([]);

  const isEditing = Boolean(hito?.id && (hito?.fechas?.length || hito?.sesiones?.length));

  // Identificar fechas que ya tienen asistencia registrada para protegerlas
  const fechasConAsistencia = new Set(
    hito?.sesiones
      ?.filter((s) => Boolean(s.asistio || s.estado === "asistio" || s.estado === "presente"))
      .map((s) => (s.fecha?.includes("T") ? s.fecha.split("T")[0] : s.fecha))
      .filter(Boolean) as string[]
  );

  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null);
      setFieldErrors({});
      setIndicesRepetidos([]);

      const loadedDates: string[] = [];
      if (hito?.fechas && hito.fechas.length > 0) {
        loadedDates.push(...hito.fechas);
      } else if (hito?.sesiones && hito.sesiones.length > 0) {
        loadedDates.push(...hito.sesiones.map((s) => s.fecha).filter(Boolean));
      }

      const normalizadas = loadedDates.map((d) => (d.includes("T") ? d.split("T")[0] : d));
      const requeridas = Math.min(
        30,
        Math.max(1, Number(hito?.sesiones_requeridas || hito?.sesiones_totales || normalizadas.length || 1)),
      );
      while (normalizadas.length < requeridas) {
        normalizadas.push("");
      }
      setFechas(normalizadas);
    }
  }, [isOpen, hito]);

  const handleAddFecha = () => {
    setFechas((prev) => [...prev, ""]);
  };

  const handleRemoveFecha = (index: number) => {
    const targetDate = fechas[index];
    if (fechasConAsistencia.has(targetDate)) {
      setErrorMessage("No se puede eliminar una fecha que ya cuenta con asistencia registrada.");
      return;
    }
    if (fechas.length === 1) return;
    setFechas((prev) => prev.filter((_, i) => i !== index));
  };

  const handleChangeFecha = (index: number, val: string) => {
    setFechas((prev) => {
      const copy = [...prev];
      copy[index] = val;
      return copy;
    });
    setIndicesRepetidos((prev) => prev.filter((item) => item !== index));
  };

  const mensajeFechaRepetida = (lista: string[]) => {
    const grupos = new Map<string, number[]>();
    lista.forEach((fecha, indice) => {
      const dia = fecha.trim();
      if (!dia) return;
      grupos.set(dia, [...(grupos.get(dia) ?? []), indice]);
    });

    const avisos: string[] = [];
    const indices: number[] = [];
    grupos.forEach((posiciones, dia) => {
      if (posiciones.length < 2) return;
      posiciones.forEach((indice) => indices.push(indice));
      const numeros = posiciones.map((indice) => `#${indice + 1}`);
      const sesiones =
        numeros.length === 1
          ? numeros[0]
          : `${numeros.slice(0, -1).join(", ")} y ${numeros[numeros.length - 1]}`;
      const [anio, mes, diaMes] = dia.split("-");
      const visible = diaMes && mes && anio ? `${diaMes}/${mes}/${anio}` : dia;
      avisos.push(`Las sesiones ${sesiones} tienen la fecha ${visible}.`);
    });

    return { avisos, indices };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    const validFechas = fechas.filter((f) => f.trim() !== "");
    if (validFechas.length === 0) {
      setErrorMessage("Debes programar al menos una fecha para las sesiones del hito.");
      return;
    }

    const repetidas = mensajeFechaRepetida(fechas);
    if (repetidas.avisos.length > 0) {
      setIndicesRepetidos(repetidas.indices);
      setErrorMessage(`No repitas la misma fecha. ${repetidas.avisos.join(" ")}`);
      return;
    }

    try {
      if (hito?.id && onEditarFechas) {
        await onEditarFechas({
          id: hito.id,
          fechas: validFechas,
        });
      } else {
        const payload: AgendarFechasHitoPayload = {
          fechas: validFechas,
          selectedBeneficiaries:
            selectedBeneficiaries.length > 0
              ? selectedBeneficiaries
              : hito?.persona_id
              ? [hito.persona_id]
              : [],
          beneficiarios:
            selectedBeneficiaries.length > 0
              ? selectedBeneficiaries
              : hito?.persona_id
              ? [hito.persona_id]
              : [],
          persona_id:
            selectedBeneficiaries.length === 1
              ? selectedBeneficiaries[0]
              : hito?.persona_id || hito?.persona?.id,
          ...(hito?.id ? { hito_id: hito.id } : {}),
        };

        await onAgendar(payload);
      }
      onClose();
    } catch (err: unknown) {
      const error = err as { data?: ApiErrorResponse; error?: string };
      const apiErrors = error.data?.errors || {};
      setFieldErrors(apiErrors);
      const msg =
        error.data?.message ||
        error.data?.mensaje ||
        error.error ||
        "Error al procesar las fechas de sesiones en el servidor.";
      setErrorMessage(msg);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        isEditing
          ? `Editar Fechas de Sesiones - Hito #${hito?.id}`
          : "Agendar Fechas de Sesiones del Hito"
      }
      description={
        isEditing
          ? "Modifica el cronograma de fechas o agrega nuevas sesiones al hito (PUT /api/hitos/{id}/fechas)."
          : selectedBeneficiaries.length > 1
          ? `Agendando cronograma simultáneo para ${selectedBeneficiaries.length} beneficiarios seleccionados (POST /api/hitos/fechas).`
          : "Registra el cronograma de fechas obligatorias de asistencia para el cumplimiento del hito (POST /api/hitos/fechas)."
      }
      maxWidth="md"
      footer={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isLoading}
            type="button"
          >
            Cancelar
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSubmit}
            isLoading={isLoading}
            type="submit"
          >
            {isEditing ? "Guardar Cambios" : "Guardar Fechas"}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMessage && (
          <div className="p-3.5 rounded-field bg-rose-700 border border-rose-900 text-white text-xs flex items-start gap-2.5 shadow-sm animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-white mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">{errorMessage}</p>
              {Object.keys(fieldErrors).length > 0 && (
                <ul className="list-disc list-inside space-y-0.5 text-[11px] text-rose-100">
                  {Object.entries(fieldErrors).map(([field, msgs]) => {
                    const indice = /^fechas\.(\d+)$/.exec(field);
                    const etiqueta = indice ? `Sesión #${Number(indice[1]) + 1}` : field;
                    return (
                      <li key={field}>
                        <strong>{etiqueta}:</strong> {msgs.join(", ")}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}

        {hito && (
          <div className="p-3.5 rounded-field bg-suave/80 border border-linea text-xs space-y-1">
            <p className="font-bold text-carbon">{hito.nombre}</p>
            {hito.persona?.expediente && (
              <p className="text-[11px] text-olivo font-mono">
                Expediente: <strong className="text-carbon">{hito.persona.expediente}</strong>
              </p>
            )}
            <p className="text-[11px] text-olivo">
              Fecha Hito Límite: <strong className="text-carbon">{hito.fecha_hito || hito.fecha}</strong>
            </p>
          </div>
        )}

        <div className="space-y-2 text-left">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-carbon flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-guinda" />
              Fechas de las Sesiones ({fechas.length})
            </label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddFecha}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              className="text-xs py-1 h-7"
            >
              Agregar Fecha
            </Button>
          </div>

          <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
            {fechas.map((fechaVal, idx) => {
              const tieneAsistencia = fechasConAsistencia.has(fechaVal);
              const repetida = indicesRepetidos.includes(idx);

              return (
                <div key={idx} className="flex items-center gap-2">
                  <span className={`w-7 text-xs font-mono font-bold text-center rounded ${repetida ? "bg-rose-700 text-white py-1" : "text-olivo"}`}>
                    #{idx + 1}
                  </span>
                  <div className={`flex-1 ${repetida ? "rounded-field ring-2 ring-rose-700" : ""}`}>
                    <Input
                      type="date"
                      value={fechaVal}
                      onChange={(e) => handleChangeFecha(idx, e.target.value)}
                      required
                      leftIcon={<Calendar className="w-4 h-4 text-olivo" />}
                    />
                  </div>

                  {tieneAsistencia && (
                    <span
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-white bg-emerald-700 border border-emerald-900 px-2 py-1 rounded shrink-0"
                      title="Esta fecha ya cuenta con asistencia registrada y no debe eliminarse"
                    >
                      <CheckCircle2 className="w-3 h-3 text-white" />
                      Asistió
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => handleRemoveFecha(idx)}
                    disabled={fechas.length === 1 || tieneAsistencia}
                    className="p-2 rounded-field text-olivo hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 disabled:cursor-not-allowed transition shrink-0"
                    title={
                      tieneAsistencia
                        ? "Esta sesión ya cuenta con asistencia registrada y debe conservarse"
                        : "Eliminar esta fecha"
                    }
                  >
                    {tieneAsistencia ? (
                      <Lock className="w-4 h-4 text-emerald-700" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </form>
    </Modal>
  );
}
