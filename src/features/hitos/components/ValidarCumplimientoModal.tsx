import { useState } from "react";
import { Modal, Button } from "@/components/ui";
import { CheckCircle2, CalendarPlus, AlertCircle } from "lucide-react";
import type { Beneficiario } from "@/features/beneficiarios/types/beneficiario.types";

export const MAX_SESIONES = 30;

type Decision = "cumplio" | "mas_sesiones";

interface ValidarCumplimientoModalProps {
  isOpen: boolean;
  onClose: () => void;
  beneficiario: Beneficiario | null;
  onValidar: (observacion: string) => Promise<void>;
  onAsignarMas: (adicionales: number, motivo: string) => Promise<void>;
  isLoading?: boolean;
}

function mensajeError(error: unknown, fallback: string) {
  const data = (error as { data?: { message?: string; mensaje?: string } })?.data;
  return data?.message || data?.mensaje || fallback;
}

/**
 * Revisión final de un beneficiario que completó sus sesiones:
 * se valida el cumplimiento o se le asignan sesiones adicionales.
 */
export function ValidarCumplimientoModal({
  isOpen,
  onClose,
  beneficiario,
  onValidar,
  onAsignarMas,
  isLoading,
}: ValidarCumplimientoModalProps) {
  const [decision, setDecision] = useState<Decision>("cumplio");
  const [adicionales, setAdicionales] = useState("1");
  const [observacion, setObservacion] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!beneficiario?.hito) return null;

  const requeridas = beneficiario.hito.sesiones_requeridas;
  const asistencias = beneficiario.hito.asistencias;
  const maxAdicionales = Math.max(0, MAX_SESIONES - requeridas);
  const cantidad = Number(adicionales);

  const guardar = async () => {
    setError(null);
    try {
      if (decision === "cumplio") {
        await onValidar(observacion.trim());
      } else {
        if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > maxAdicionales) {
          setError(`Indica entre 1 y ${maxAdicionales} sesiones adicionales.`);
          return;
        }
        if (!observacion.trim()) {
          setError("Escribe el motivo por el que necesita más sesiones.");
          return;
        }
        await onAsignarMas(cantidad, observacion.trim());
      }
      onClose();
    } catch (err) {
      setError(mensajeError(err, "No se pudo guardar la validación."));
    }
  };

  const opcion = (activa: boolean, tono: "verde" | "guinda") =>
    `p-3.5 rounded-tile border text-left transition cursor-pointer ${
      activa
        ? tono === "verde"
          ? "bg-emerald-50 border-emerald-300 shadow-xs"
          : "bg-guinda/5 border-guinda/40 shadow-xs"
        : "bg-white border-linea hover:bg-suave"
    }`;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Validar cumplimiento de sesiones"
      description={`${beneficiario.nombre} · DNI ${beneficiario.dni}`}
      maxWidth="md"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={guardar} isLoading={isLoading}>
            {decision === "cumplio" ? "Validar cumplimiento" : "Asignar sesiones"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="p-4 rounded-tile bg-suave/80 border border-linea">
          <div className="flex items-center justify-between text-sm">
            <span className="font-bold text-carbon">Asistió a {asistencias} de {requeridas} sesiones</span>
            <span className="font-black text-carbon tabular-nums">
              {requeridas > 0 ? Math.min(100, Math.round((asistencias / requeridas) * 100)) : 0} %
            </span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-white overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-600"
              style={{ width: `${requeridas > 0 ? Math.min(100, (asistencias / requeridas) * 100) : 0}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button type="button" onClick={() => setDecision("cumplio")} className={opcion(decision === "cumplio", "verde")}>
            <span className="flex items-center gap-2 text-sm font-bold text-carbon">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Cumplió
            </span>
            <span className="block text-xs text-olivo mt-1">Se valida el hito y queda listo para el reporte.</span>
          </button>
          <button
            type="button"
            onClick={() => setDecision("mas_sesiones")}
            disabled={maxAdicionales === 0}
            className={`${opcion(decision === "mas_sesiones", "guinda")} disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <span className="flex items-center gap-2 text-sm font-bold text-carbon">
              <CalendarPlus className="w-4 h-4 text-guinda" />
              Necesita más sesiones
            </span>
            <span className="block text-xs text-olivo mt-1">
              {maxAdicionales === 0
                ? `Ya tiene el máximo de ${MAX_SESIONES} sesiones.`
                : "Se suman sesiones y luego se programan sus fechas."}
            </span>
          </button>
        </div>

        {decision === "mas_sesiones" && (
          <div>
            <label className="block text-xs font-bold text-olivo mb-1.5" htmlFor="sesiones-adicionales">
              Sesiones adicionales (1 a {maxAdicionales})
            </label>
            <input
              id="sesiones-adicionales"
              type="number"
              min={1}
              max={maxAdicionales}
              value={adicionales}
              onChange={(e) => setAdicionales(e.target.value)}
              className="w-full text-sm font-bold bg-suave/80 border border-linea rounded-field px-3 py-2.5 text-carbon focus:outline-none focus:border-guinda focus:bg-white"
            />
            {Number.isInteger(cantidad) && cantidad > 0 && (
              <p className="text-xs text-olivo mt-1.5">
                Pasará de {requeridas} a <strong className="text-carbon">{requeridas + cantidad}</strong> sesiones.
              </p>
            )}
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-olivo mb-1.5" htmlFor="observacion-validacion">
            {decision === "cumplio" ? "Observación (opcional)" : "Motivo"}
          </label>
          <textarea
            id="observacion-validacion"
            rows={3}
            value={observacion}
            onChange={(e) => setObservacion(e.target.value)}
            placeholder={
              decision === "cumplio"
                ? "Constancia de la revisión..."
                : "Por qué necesita sesiones adicionales..."
            }
            className="w-full rounded-field border border-linea bg-white px-3.5 py-2.5 text-xs text-carbon placeholder:text-carbon/40 focus:border-guinda focus:outline-none resize-none font-medium"
          />
        </div>

        {error && (
          <p className="flex items-start gap-1.5 text-xs font-bold text-guinda">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
