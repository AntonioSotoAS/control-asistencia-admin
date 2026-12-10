import React, { useState, useRef } from "react";
import { Modal, Button, Input } from "@/components/ui";
import {
  Calendar,
  UploadCloud,
  X,
  AlertCircle,
  FileCheck,
  Search,
  User,
} from "lucide-react";
import { useGetBeneficiariosQuery } from "@/features/beneficiarios/services/beneficiariosApi";
import type {
  RegistrarJustificacionPayload,
  ApiErrorResponse,
} from "../types/justificacion.types";

interface JustificacionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (payload: RegistrarJustificacionPayload) => Promise<void>;
  isLoading?: boolean;
  /** Valores con los que se abre el formulario (p. ej. desde una falta del dashboard). */
  inicial?: {
    personaId?: number;
    nombre?: string;
    dni?: string;
    fecha?: string;
    sesionId?: number;
  };
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export function JustificacionModal({
  isOpen,
  onClose,
  onSave,
  isLoading,
  inicial,
}: JustificacionModalProps) {
  const today = new Date().toISOString().split("T")[0];

  const [fecha, setFecha] = useState(inicial?.fecha ?? today);
  const [motivo, setMotivo] = useState("");
  const [personaId, setPersonaId] = useState<number | "">(inicial?.personaId ?? "");
  const [personaNombre, setPersonaNombre] = useState(inicial?.nombre ?? "");
  const [personaDni, setPersonaDni] = useState(inicial?.dni ?? "");
  const [busquedaPersona, setBusquedaPersona] = useState("");
  const [sesionId, setSesionId] = useState<number | "">(inicial?.sesionId ?? "");
  const [archivo, setArchivo] = useState<File | null>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setFecha(today);
    setMotivo("");
    setPersonaId("");
    setPersonaNombre("");
    setPersonaDni("");
    setBusquedaPersona("");
    setSesionId("");
    setArchivo(null);
    setErrorMessage(null);
    setFieldErrors({});
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      setErrorMessage("El archivo supera el tamaño límite permitido de 5 MB.");
      setArchivo(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const validTypes = [
      "application/pdf",
      "image/jpeg",
      "image/jpg",
      "image/png",
    ];

    if (!validTypes.includes(file.type)) {
      setErrorMessage("Formato no admitido. Debe ser un archivo PDF, JPG o PNG.");
      setArchivo(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setErrorMessage(null);
    setArchivo(file);
  };

  const handleRemoveFile = () => {
    setArchivo(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    if (personaId === "") {
      setErrorMessage("Elige al beneficiario de quien registras la justificación.");
      return;
    }

    if (!fecha) {
      setErrorMessage("La fecha de inasistencia es obligatoria.");
      return;
    }

    if (!motivo.trim()) {
      setErrorMessage("El motivo de la justificación es obligatorio.");
      return;
    }

    try {
      const payload: RegistrarJustificacionPayload = {
        fecha,
        motivo: motivo.trim(),
        persona_id: Number(personaId),
        sesion_id: sesionId !== "" ? Number(sesionId) : null,
        archivo,
      };

      await onSave(payload);
      resetForm();
      onClose();
    } catch (err: unknown) {
      const error = err as { data?: ApiErrorResponse; error?: string };
      const apiErrors = error.data?.errors || {};
      setFieldErrors(apiErrors);
      const msg =
        error.data?.message ||
        error.data?.mensaje ||
        error.error ||
        "Error al registrar la justificación en el servidor.";
      setErrorMessage(msg);
    }
  };

  const busqueda = busquedaPersona.trim();
  const puedeBuscar = busqueda.length >= 2 && personaId === "";
  const { data: listadoPersonas, isFetching: buscandoPersona } = useGetBeneficiariosQuery(
    { q: busqueda, limit: 8 },
    { skip: !isOpen || !puedeBuscar },
  );
  const personas = listadoPersonas?.items ?? [];

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        resetForm();
        onClose();
      }}
      title={personaNombre ? `Justificación de ${personaNombre}` : "Registrar justificación"}
      description="El personal registra la inasistencia de un beneficiario y adjunta el sustento."
      maxWidth="md"
      footer={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              resetForm();
              onClose();
            }}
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
            Registrar Justificación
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
                  {Object.entries(fieldErrors).map(([field, msgs]) => (
                    <li key={field}>
                      <strong>{field}:</strong> {msgs.join(", ")}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        <div className="p-3 rounded-field bg-suave/80 border border-linea text-sm space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wide text-olivo">Beneficiario</p>
          {personaId !== "" ? (
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 font-bold text-carbon">
                  <User className="w-4 h-4 text-guinda shrink-0" />
                  <span className="truncate">{personaNombre}</span>
                </div>
                {personaDni && (
                  <p className="text-xs text-olivo mt-1">DNI {personaDni}</p>
                )}
              </div>
              <button
                type="button"
                className="text-xs font-bold text-guinda shrink-0"
                onClick={() => {
                  setPersonaId("");
                  setPersonaNombre("");
                  setPersonaDni("");
                }}
              >
                Cambiar
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-olivo/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={busquedaPersona}
                  onChange={(e) => setBusquedaPersona(e.target.value)}
                  placeholder="Nombre o DNI del beneficiario"
                  className="w-full text-sm bg-white border border-linea rounded-field pl-9 pr-3 py-2 text-carbon placeholder:text-carbon/40 focus:outline-none focus:border-guinda"
                  autoFocus
                />
              </div>
              {busqueda.trim().length < 2 ? (
                <p className="text-xs text-olivo">Escribe al menos 2 caracteres para buscar a la persona.</p>
              ) : buscandoPersona ? (
                <p className="text-xs text-olivo">Buscando...</p>
              ) : personas.length === 0 ? (
                <p className="text-xs text-olivo">No hay beneficiarios con ese dato.</p>
              ) : (
                <ul className="border border-linea rounded-field bg-white divide-y divide-linea max-h-40 overflow-auto">
                  {personas.map((persona) => (
                    <li key={persona.id}>
                      <button
                        type="button"
                        className="w-full text-left px-3 py-2 hover:bg-suave"
                        onClick={() => {
                          setPersonaId(persona.id);
                          setPersonaNombre(persona.nombre);
                          setPersonaDni(persona.dni);
                          setBusquedaPersona("");
                          setErrorMessage(null);
                        }}
                      >
                        <span className="block text-sm font-bold text-carbon">{persona.nombre}</span>
                        <span className="block text-[11px] text-olivo">DNI {persona.dni}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Fecha y Sesión */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Fecha de la Inasistencia *"
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            required
            error={fieldErrors.fecha?.[0]}
            leftIcon={<Calendar className="w-4 h-4 text-olivo" />}
          />

          <Input
            label="ID de la Sesión (Opcional)"
            type="number"
            placeholder="Ej. 10"
            value={sesionId}
            onChange={(e) =>
              setSesionId(e.target.value ? Number(e.target.value) : "")
            }
            error={fieldErrors.sesion_id?.[0]}
            helperText="Número de sesión programada en el sistema."
          />
        </div>

        {/* Motivo */}
        <div className="space-y-1.5 text-left">
          <label className="block text-sm font-semibold text-carbon">
            Motivo de la Inasistencia *
          </label>
          <textarea
            rows={3}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            required
            placeholder="Describe detalladamente el motivo de la inasistencia (cita médica, citación judicial, urgencia familiar, etc.)..."
            className="w-full rounded-field border border-linea bg-white px-3.5 py-2.5 text-xs text-carbon placeholder:text-carbon/40 focus:border-guinda focus:outline-none transition resize-none font-medium"
          />
          {fieldErrors.motivo?.[0] && (
            <p className="text-[11px] text-rose-600 font-semibold">
              {fieldErrors.motivo[0]}
            </p>
          )}
        </div>

        {/* Archivo sustento */}
        <div className="space-y-1.5 text-left">
          <label className="block text-sm font-semibold text-carbon">
            Documento de Sustento (Opcional)
          </label>
          <p className="text-[11px] text-olivo">
            Formatos admitidos: <strong>PDF, JPG, PNG</strong> (tamaño máximo: 5 MB).
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            onChange={handleFileChange}
            className="hidden"
            id="archivo-sustento-input"
          />

          {archivo ? (
            <div className="flex items-center justify-between p-3.5 rounded-field bg-emerald-50/70 border border-emerald-200 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <p className="font-bold text-carbon truncate">{archivo.name}</p>
                  <p className="text-[11px] text-olivo">
                    {(archivo.size / (1024 * 1024)).toFixed(2)} MB • {archivo.type}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRemoveFile}
                className="p-1 rounded-md text-olivo hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                title="Quitar archivo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <label
              htmlFor="archivo-sustento-input"
              className="flex flex-col items-center justify-center p-5 rounded-tile border-2 border-dashed border-linea/80 hover:border-guinda/60 hover:bg-suave/40 transition cursor-pointer group text-center"
            >
              <UploadCloud className="w-7 h-7 text-olivo group-hover:text-guinda transition mb-1.5" />
              <span className="text-xs font-bold text-carbon group-hover:text-guinda">
                Haz clic para adjuntar el certificado o constancia
              </span>
              <span className="text-[11px] text-olivo/70 mt-0.5">
                PDF o fotografía legible hasta 5 MB
              </span>
            </label>
          )}

          {fieldErrors.archivo?.[0] && (
            <p className="text-[11px] text-rose-600 font-semibold">
              {fieldErrors.archivo[0]}
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
}
