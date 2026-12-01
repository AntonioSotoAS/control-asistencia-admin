import React, { useState, useEffect, useRef } from "react";
import { Modal, Button, Input } from "@/components/ui";
import {
  AlertCircle,
  Calendar,
  Clock,
  Upload,
  FileText,
  Image as ImageIcon,
  X,
  CheckCircle2,
  User,
  Search,
} from "lucide-react";
import { useGetBeneficiariosQuery } from "@/features/beneficiarios/services/beneficiariosApi";
import { useDebounce } from "@/shared/hooks/useDebounce";
import type {
  RegistrarSesionPayload,
  SesionAsistencia,
  ApiErrorResponse,
} from "../types/asistencia.types";

interface RegistroAsistenciaModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: (Partial<SesionAsistencia> & {
    personaNombre?: string;
    personaDni?: string;
    hitoNombre?: string;
  }) | null;
  onRegistrar: (payload: RegistrarSesionPayload) => Promise<void>;
  isLoading?: boolean;
}

export function RegistroAsistenciaModal({
  isOpen,
  onClose,
  initialData,
  onRegistrar,
  isLoading,
}: RegistroAsistenciaModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [personaId, setPersonaId] = useState<number | "">("");
  const [personaNombre, setPersonaNombre] = useState("");
  const [personaDni, setPersonaDni] = useState("");
  const [hitoNombre, setHitoNombre] = useState("");
  const [busquedaPersona, setBusquedaPersona] = useState("");
  const busqueda = useDebounce(busquedaPersona, 300);
  const [hitoId, setHitoId] = useState<number | "">("");
  const [numero, setNumero] = useState<number | "">("");
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");
  const [tipo, setTipo] = useState<"presencial" | "virtual">("presencial");
  const [asistio, setAsistio] = useState(true);
  const [observacion, setObservacion] = useState("");
  const [archivoPrueba, setArchivoPrueba] = useState<File | null>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!isOpen) return;

    const hoy = new Date().toISOString().split("T")[0];
    const ahora = new Date().toTimeString().slice(0, 5);

    setErrorMessage(null);
    setFieldErrors({});
    setArchivoPrueba(null);

    if (initialData) {
      setPersonaId(initialData.persona_id ?? "");
      setPersonaNombre(
        initialData.personaNombre || initialData.beneficiarioNombre || "",
      );
      setPersonaDni(initialData.personaDni || initialData.beneficiarioDni || "");
      setHitoNombre(initialData.hitoNombre || "");
      setBusquedaPersona("");
      setHitoId(initialData.hito_id ?? "");
      setNumero(initialData.numero ?? "");
      const f = initialData.fecha?.includes("T")
        ? initialData.fecha.split("T")[0]
        : initialData.fecha || hoy;
      setFecha(f);
      setHora(initialData.hora && initialData.hora !== "—" ? initialData.hora : ahora);
      setTipo((initialData.tipo as "presencial" | "virtual") || "presencial");
      setAsistio(initialData.asistio ?? true);
      setObservacion(initialData.notas || initialData.observacion || "");
      return;
    }

    setPersonaId("");
    setPersonaNombre("");
    setPersonaDni("");
    setHitoNombre("");
    setBusquedaPersona("");
    setHitoId("");
    setNumero("");
    setFecha(hoy);
    setHora(ahora);
    setTipo("presencial");
    setAsistio(true);
    setObservacion("");
  }, [isOpen, initialData]);

  const elegirArchivo = (file?: File) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("El archivo supera los 5 MB.");
      return;
    }
    setArchivoPrueba(file);
    setErrorMessage(null);
  };

  const quitarArchivo = () => {
    setArchivoPrueba(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const cerrar = () => {
    setErrorMessage(null);
    setFieldErrors({});
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    if (personaId === "") {
      setErrorMessage("Elige al beneficiario de quien marcas la asistencia.");
      return;
    }

    if (!fecha) {
      setErrorMessage("Indica la fecha de la sesión.");
      return;
    }

    try {
      const payload: RegistrarSesionPayload = {
        fecha,
        hora: hora || undefined,
        tipo,
        asistio,
        persona_id: Number(personaId),
        hito_id: hitoId !== "" ? Number(hitoId) : undefined,
        numero: numero !== "" ? Number(numero) : undefined,
        estado: asistio ? "PRESENTE" : "FALTA",
        metodo: "PANEL_WEB",
        notas: observacion.trim() || undefined,
        observacion: observacion.trim() || undefined,
        comprobante: archivoPrueba,
      };

      await onRegistrar(payload);
      cerrar();
    } catch (err: unknown) {
      const error = err as { data?: ApiErrorResponse; error?: string };
      const apiErrors = error.data?.errors || {};
      setFieldErrors(apiErrors);
      setErrorMessage(
        error.data?.message ||
          error.data?.mensaje ||
          error.error ||
          "No se pudo guardar la asistencia.",
      );
    }
  };

  const puedeBuscar = busqueda.trim().length >= 2 && personaId === "";
  const { data: listadoPersonas, isFetching: buscandoPersona } = useGetBeneficiariosQuery(
    { q: busqueda.trim(), limit: 8 },
    { skip: !isOpen || !puedeBuscar },
  );
  const personas = listadoPersonas?.items ?? [];

  return (
    <Modal
      isOpen={isOpen}
      onClose={cerrar}
      title={personaNombre ? `Asistencia de ${personaNombre}` : "Marcar asistencia"}
      description="El personal registra la asistencia de un beneficiario."
      maxWidth="md"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={cerrar} disabled={isLoading} type="button">
            Cancelar
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSubmit}
            isLoading={isLoading}
            type="submit"
            className="bg-[#562599] hover:bg-[#471e7f] text-white font-bold"
          >
            Guardar asistencia
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {errorMessage && (
          <div className="p-3 rounded-field bg-rose-700 border border-rose-900 text-white text-xs flex items-start gap-2 shadow-sm">
            <AlertCircle className="w-4 h-4 shrink-0 text-white mt-0.5" />
            <div>
              <p className="font-bold">{errorMessage}</p>
              {Object.keys(fieldErrors).length > 0 && (
                <ul className="list-disc list-inside mt-1 text-[11px] text-rose-100">
                  {Object.entries(fieldErrors).map(([field, msgs]) => (
                    <li key={field}>
                      {field}: {msgs.join(", ")}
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
                  <span className="truncate">{personaNombre || `Persona #${personaId}`}</span>
                </div>
                <p className="text-xs text-olivo mt-1">
                  {[personaDni ? `DNI ${personaDni}` : "", hitoNombre, numero !== "" ? `Sesión ${numero}` : ""]
                    .filter(Boolean)
                    .join(" · ") || "Asistencia de este beneficiario"}
                </p>
              </div>
              {!initialData?.persona_id && (
                <button
                  type="button"
                  className="text-xs font-bold text-guinda shrink-0"
                  onClick={() => {
                    setPersonaId("");
                    setPersonaNombre("");
                    setPersonaDni("");
                    setHitoId("");
                    setHitoNombre("");
                  }}
                >
                  Cambiar
                </button>
              )}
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
                          setHitoId(persona.hito?.id ?? "");
                          setHitoNombre(persona.hito?.titulo || "");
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

        <fieldset className="space-y-2">
          <legend className="text-sm font-bold text-carbon">¿Asistió?</legend>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAsistio(true)}
              className={`p-3 rounded-field border text-sm font-bold flex items-center justify-center gap-2 ${
                asistio
                  ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                  : "bg-white border-linea text-olivo"
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              Sí
            </button>
            <button
              type="button"
              onClick={() => setAsistio(false)}
              className={`p-3 rounded-field border text-sm font-bold flex items-center justify-center gap-2 ${
                !asistio
                  ? "bg-rose-50 border-rose-500 text-rose-800"
                  : "bg-white border-linea text-olivo"
              }`}
            >
              <X className="w-4 h-4" />
              No
            </button>
          </div>
        </fieldset>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Fecha"
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            required
            error={fieldErrors.fecha?.[0]}
            leftIcon={<Calendar className="w-4 h-4 text-olivo" />}
          />
          <Input
            label="Hora (opcional)"
            type="time"
            value={hora}
            onChange={(e) => setHora(e.target.value)}
            error={fieldErrors.hora?.[0]}
            leftIcon={<Clock className="w-4 h-4 text-olivo" />}
          />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-bold text-carbon">Tipo de sesión</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["presencial", "virtual"] as const).map((opcion) => (
              <button
                key={opcion}
                type="button"
                onClick={() => setTipo(opcion)}
                className={`p-2.5 rounded-field border text-sm font-bold capitalize ${
                  tipo === opcion
                    ? "border-guinda bg-guinda/5 text-guinda"
                    : "bg-white border-linea text-olivo"
                }`}
              >
                {opcion === "presencial" ? "Presencial" : "Virtual"}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-carbon">Comprobante</span>
            <span className="text-[11px] text-olivo">Opcional · PDF, JPG o PNG · 5 MB</span>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => elegirArchivo(e.target.files?.[0])}
            className="hidden"
          />
          {!archivoPrueba ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full p-3 rounded-field border border-dashed border-linea bg-suave/40 hover:bg-suave text-sm font-bold text-carbon flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4 text-guinda" />
              Adjuntar archivo
            </button>
          ) : (
            <div className="p-3 rounded-field bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2 min-w-0">
                {archivoPrueba.name.toLowerCase().endsWith(".pdf") ? (
                  <FileText className="w-4 h-4 text-emerald-700 shrink-0" />
                ) : (
                  <ImageIcon className="w-4 h-4 text-emerald-700 shrink-0" />
                )}
                <span className="font-bold text-carbon truncate">{archivoPrueba.name}</span>
              </div>
              <button type="button" onClick={quitarArchivo} className="text-olivo hover:text-rose-600" title="Quitar archivo">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          {initialData?.comprobante && !archivoPrueba && (
            <p className="text-xs text-olivo">
              Archivo actual:{" "}
              {initialData.comprobante_url ? (
                <a href={initialData.comprobante_url} target="_blank" rel="noreferrer" className="font-bold text-guinda hover:underline">
                  {initialData.comprobante}
                </a>
              ) : (
                <span className="font-semibold text-carbon">{initialData.comprobante}</span>
              )}
            </p>
          )}
        </div>

        <Input
          label="Nota (opcional)"
          placeholder="Ejemplo: trajo la constancia del centro de salud"
          value={observacion}
          onChange={(e) => setObservacion(e.target.value)}
          error={fieldErrors.notas?.[0] || fieldErrors.observacion?.[0]}
        />
      </form>
    </Modal>
  );
}

export default RegistroAsistenciaModal;
