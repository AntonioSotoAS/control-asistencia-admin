import { Fragment, useEffect, useState } from "react";
import { Button, Modal } from "@/components/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { BadgeCheck, CalendarDays, ChevronLeft, ChevronRight, Flag, Pencil, Search, Trash2 } from "lucide-react";
import { useGetBeneficiariosQuery } from "@/features/beneficiarios/services/beneficiariosApi";
import type { Beneficiario } from "@/features/beneficiarios/types/beneficiario.types";
import { useDebounce } from "@/shared/hooks/useDebounce";
import {
  useDefinirSesionesHitoMutation,
  useEditarFechasHitoMutation,
  useEliminarHitoMutation,
  useRevisarFechasHitoMutation,
} from "../services/hitosApi";
import { ValidarCumplimientoModal } from "./ValidarCumplimientoModal";
import { AgendarFechasModal } from "./AgendarFechasModal";
import { FechasSesionesLista } from "./FechasSesionesLista";
import type { HitoAdmin } from "../types/hito.types";

const POR_PAGINA = 15;

function hitoParaProgramar(beneficiario: Beneficiario): HitoAdmin {
  const hito = beneficiario.hito;
  const sesiones = hito?.sesiones || [];
  return {
    id: hito?.id ?? null,
    persona_id: beneficiario.id,
    nombre: beneficiario.nombre,
    revision: hito?.revision || "pendiente",
    estado: hito?.estado || "activo",
    sesiones_requeridas: hito?.sesiones_requeridas || sesiones.length,
    fechas: sesiones.map((sesion) => sesion.fecha || "").filter(Boolean),
    sesiones: sesiones.map((sesion) => ({
      id: sesion.id,
      numero: sesion.numero ?? undefined,
      fecha: sesion.fecha || "",
      asistio: Boolean(sesion.asistio),
    })),
    persona: {
      id: beneficiario.id,
      nombre: beneficiario.nombre,
      dni: beneficiario.dni,
    },
  };
}

type EstadoRevision = "pendiente" | "valida" | "observada";

function estadoRevision(revision?: string | null): EstadoRevision {
  const r = (revision || "").toLowerCase();
  if (r === "valida" || r === "válida") return "valida";
  if (r === "observada") return "observada";
  return "pendiente";
}

function completoSesiones(beneficiario: Beneficiario): boolean {
  const hito = beneficiario.hito;
  if (!hito || hito.sesiones_requeridas <= 0) return false;
  return Boolean(hito.completado) || hito.asistencias >= hito.sesiones_requeridas;
}

function mensajeError(error: unknown, fallback: string) {
  const data = (error as { data?: { message?: string; mensaje?: string } })?.data;
  return data?.message || data?.mensaje || fallback;
}

interface HitosSesionesPanelProps {
  onAviso?: (mensaje: string) => void;
  /** Persona a mostrar al abrir: se busca por DNI y se despliegan sus fechas. */
  personaInicial?: { id: number; dni?: string } | null;
  /** Al pulsar un nombre: el contenedor lo deja seleccionado en todas las pestañas. */
  onSeleccionar?: (beneficiario: Beneficiario) => void;
}

export function HitosSesionesPanel({ onAviso, personaInicial, onSeleccionar }: HitosSesionesPanelProps) {
  const [searchTerm, setSearchTerm] = useState(personaInicial?.dni ?? "");
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [page, setPage] = useState(1);
  const [seleccionado, setSeleccionado] = useState<Beneficiario | null>(null);
  const [sesiones, setSesiones] = useState("6");
  const [error, setError] = useState<string | null>(null);
  const [confirmarBorrado, setConfirmarBorrado] = useState<Beneficiario | null>(null);
  const [errorBorrado, setErrorBorrado] = useState<string | null>(null);
  const [fechasAbiertas, setFechasAbiertas] = useState<number | null>(personaInicial?.id ?? null);
  const [hitoParaFechas, setHitoParaFechas] = useState<HitoAdmin | null>(null);
  const [paraValidar, setParaValidar] = useState<Beneficiario | null>(null);
  const [revisarHito, { isLoading: revisando }] = useRevisarFechasHitoMutation();

  const [definirSesiones, { isLoading: guardando }] = useDefinirSesionesHitoMutation();
  const [eliminarHito, { isLoading: eliminando }] = useEliminarHitoMutation();
  const [editarFechas, { isLoading: guardandoFechas }] = useEditarFechasHitoMutation();

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const { data, currentData, isLoading, isFetching } = useGetBeneficiariosQuery({
    q: debouncedSearch,
    page,
    limit: POR_PAGINA,
  });
  // Skeleton en la primera carga y al cambiar de búsqueda o página; un refresco
  // en segundo plano mantiene visibles los datos actuales.
  const cargando = isLoading || (isFetching && !currentData);

  const beneficiarios = data?.items ?? [];
  const paginacion = data?.pagination;

  const abrir = (beneficiario: Beneficiario) => {
    setSeleccionado(beneficiario);
    setSesiones(String(beneficiario.hito?.sesiones_requeridas || 6));
    setError(null);
  };

  const guardar = async () => {
    if (!seleccionado) return;
    const cantidad = Number(sesiones);
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 30) {
      setError("Indica un número entero entre 1 y 30.");
      return;
    }
    try {
      await definirSesiones({ personaId: seleccionado.id, sesiones: cantidad }).unwrap();
      const accion = seleccionado.hito ? "actualizado" : "registrado";
      onAviso?.(`Número de sesiones ${accion} para ${seleccionado.nombre}: ${cantidad}.`);
      setSeleccionado(null);
    } catch (err) {
      setError(mensajeError(err, "No se pudo guardar el número de sesiones."));
    }
  };

  const eliminar = async () => {
    const hitoId = confirmarBorrado?.hito?.id;
    if (!hitoId || !confirmarBorrado) return;
    try {
      await eliminarHito(hitoId).unwrap();
      onAviso?.(`Se eliminaron las sesiones de ${confirmarBorrado.nombre}.`);
      setConfirmarBorrado(null);
      setErrorBorrado(null);
    } catch (err) {
      setErrorBorrado(mensajeError(err, "No se pudieron eliminar las sesiones."));
    }
  };

  const validarCumplimiento = async (observacion: string) => {
    const hitoId = paraValidar?.hito?.id;
    if (!paraValidar || !hitoId) return;
    await revisarHito({
      id: hitoId,
      valido: true,
      revision: "valida",
      observacion: observacion || undefined,
    }).unwrap();
    onAviso?.(`Se validó el cumplimiento de ${paraValidar.nombre}.`);
  };

  const asignarMasSesiones = async (adicionales: number, motivo: string) => {
    const hito = paraValidar?.hito;
    if (!paraValidar || !hito) return;
    const total = hito.sesiones_requeridas + adicionales;
    await definirSesiones({ personaId: paraValidar.id, sesiones: total }).unwrap();
    // Vuelve a quedar pendiente: se validará cuando cumpla las nuevas sesiones.
    await revisarHito({
      id: hito.id,
      valido: false,
      revision: "pendiente",
      observacion: `Se asignaron ${adicionales} sesión(es) adicional(es). ${motivo}`,
    }).unwrap();
    setFechasAbiertas(paraValidar.id);
    onAviso?.(
      `${paraValidar.nombre} ahora tiene ${total} sesiones. Programa las fechas de las nuevas sesiones.`,
    );
  };

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-tile border border-linea/80 shadow-xs space-y-3" data-tour="sesiones-buscar">
        <div>
          <h3 className="text-sm font-extrabold text-carbon flex items-center gap-2">
            <Flag className="w-4 h-4 text-guinda" />
            Número de sesiones
          </h3>
          <p className="text-xs text-olivo mt-1">
            Registra, cambia o elimina cuántas sesiones tendrá cada beneficiario. El mínimo es 1 y el máximo 30.
          </p>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-olivo/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nombre, DNI o expediente"
            className="w-full text-sm font-medium bg-suave/80 border border-linea rounded-field pl-10 pr-4 py-2.5 text-carbon placeholder:text-carbon/40 focus:outline-none focus:border-guinda focus:bg-white transition"
          />
        </div>
      </div>

      <div className="bg-white rounded-tile border border-linea/80 shadow-xs overflow-hidden" data-tour="sesiones-tabla">
        {cargando ? (
          <SesionesTablaSkeleton />
        ) : beneficiarios.length === 0 ? (
          <div className="p-12 text-center text-xs text-olivo">
            No hay beneficiarios que coincidan con la búsqueda.
          </div>
        ) : (
          <table className="w-full text-sm">
            <EncabezadoSesiones />
            <tbody>
              {beneficiarios.map((beneficiario) => {
                const requeridas = beneficiario.hito?.sesiones_requeridas ?? 0;
                const asistencias = beneficiario.hito?.asistencias ?? 0;
                const puedeEliminar = Boolean(beneficiario.hito?.id) && asistencias === 0;
                const abierta = fechasAbiertas === beneficiario.id;
                return (
                  <Fragment key={beneficiario.id}>
                  <tr
                    className={`border-t border-linea/70 align-top ${
                      personaInicial?.id === beneficiario.id ? "bg-guinda/5" : ""
                    }`}
                  >
                    <td className="px-4 py-3">
                      {onSeleccionar ? (
                        <button
                          type="button"
                          onClick={() => onSeleccionar(beneficiario)}
                          className="font-bold text-carbon text-left hover:text-guinda hover:underline cursor-pointer"
                          title="Seleccionar en todas las pestañas"
                        >
                          {beneficiario.nombre}
                        </button>
                      ) : (
                        <div className="font-bold text-carbon">{beneficiario.nombre}</div>
                      )}
                      <div className="text-[11px] text-olivo font-mono">
                        {beneficiario.dni}
                        {beneficiario.expediente ? ` · ${beneficiario.expediente}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-black text-carbon">
                      {beneficiario.hito ? requeridas : "Sin sesiones"}
                      {beneficiario.hito && (
                        <button
                          type="button"
                          className="mt-1 flex items-center gap-1 text-[11px] font-bold text-guinda"
                          onClick={() =>
                            setFechasAbiertas((actual) =>
                              actual === beneficiario.id ? null : beneficiario.id,
                            )
                          }
                        >
                          <CalendarDays className="w-3.5 h-3.5" />
                          {abierta ? "Ocultar fechas" : "Ver fechas"}
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3 text-carbon">
                      {beneficiario.hito ? asistencias : "—"}
                      {completoSesiones(beneficiario) && (
                        <span
                          className={`mt-1 block w-fit text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                            estadoRevision(beneficiario.hito?.revision) === "valida"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : estadoRevision(beneficiario.hito?.revision) === "observada"
                                ? "bg-rose-50 text-rose-800 border-rose-200"
                                : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {estadoRevision(beneficiario.hito?.revision) === "valida"
                            ? "Cumplió · validado"
                            : estadoRevision(beneficiario.hito?.revision) === "observada"
                              ? "Cumplió · observado"
                              : "Cumplió · por validar"}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        {completoSesiones(beneficiario) && (
                          <Button
                            variant={estadoRevision(beneficiario.hito?.revision) === "valida" ? "outline" : "primary"}
                            size="sm"
                            className="h-8 px-2 text-xs"
                            onClick={() => setParaValidar(beneficiario)}
                            data-tour="sesiones-validar"
                            title="Validar si cumplió o asignar más sesiones"
                          >
                            <BadgeCheck className="w-3.5 h-3.5 mr-1" />
                            {estadoRevision(beneficiario.hito?.revision) === "valida" ? "Revisar" : "Validar"}
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 px-2 text-xs"
                          onClick={() => abrir(beneficiario)}
                        >
                          <Pencil className="w-3.5 h-3.5 mr-1" />
                          {beneficiario.hito ? "Editar" : "Registrar"}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 px-2 text-xs"
                          disabled={!puedeEliminar}
                          title={
                            !beneficiario.hito
                              ? "Aún no tiene sesiones"
                              : asistencias > 0
                                ? "Tiene asistencias registradas"
                                : "Eliminar sesiones"
                          }
                          onClick={() => {
                            setErrorBorrado(null);
                            setConfirmarBorrado(beneficiario);
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                  {abierta && beneficiario.hito && (
                    <tr className="bg-suave/40">
                      <td colSpan={4} className="px-4 py-3">
                        <FechasSesionesLista
                          requeridas={requeridas}
                          sesiones={beneficiario.hito.sesiones || []}
                          onProgramar={() => setHitoParaFechas(hitoParaProgramar(beneficiario))}
                        />
                      </td>
                    </tr>
                  )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {paginacion && paginacion.total > 0 && (
        <div className="bg-white rounded-tile border border-linea/80 shadow-xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-olivo">
          <div>
            Mostrando <strong className="text-carbon">{paginacion.from ?? 0}</strong>
            –<strong className="text-carbon">{paginacion.to ?? 0}</strong> de{" "}
            <strong className="text-carbon">{paginacion.total}</strong>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-2 text-xs"
              disabled={paginacion.current_page <= 1 || isFetching}
              onClick={() => setPage((actual) => Math.max(1, actual - 1))}
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Anterior
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-2 text-xs"
              disabled={!paginacion.has_more_pages || isFetching}
              onClick={() => setPage((actual) => actual + 1)}
            >
              Siguiente
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      <ValidarCumplimientoModal
        key={paraValidar?.id ?? "ninguno"}
        isOpen={Boolean(paraValidar)}
        onClose={() => setParaValidar(null)}
        beneficiario={paraValidar}
        onValidar={validarCumplimiento}
        onAsignarMas={asignarMasSesiones}
        isLoading={revisando || guardando}
      />

      <AgendarFechasModal
        isOpen={Boolean(hitoParaFechas)}
        onClose={() => setHitoParaFechas(null)}
        hito={hitoParaFechas}
        onAgendar={async () => {}}
        onEditarFechas={async ({ id, fechas }) => {
          await editarFechas({ id, fechas }).unwrap();
          onAviso?.("Fechas de las sesiones actualizadas.");
          setHitoParaFechas(null);
        }}
        isLoading={guardandoFechas}
      />

      <Modal
        isOpen={Boolean(seleccionado)}
        onClose={() => setSeleccionado(null)}
        title={seleccionado?.hito ? "Editar número de sesiones" : "Registrar número de sesiones"}
        description={seleccionado ? seleccionado.nombre : undefined}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSeleccionado(null)} disabled={guardando}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={guardar} isLoading={guardando}>
              Guardar
            </Button>
          </div>
        }
      >
        <label className="block text-xs font-bold text-olivo mb-1.5" htmlFor="numero-sesiones">
          Sesiones que tendrá (1 a 30)
        </label>
        <input
          id="numero-sesiones"
          type="number"
          min={1}
          max={30}
          value={sesiones}
          onChange={(e) => setSesiones(e.target.value)}
          className="w-full text-sm font-bold bg-suave/80 border border-linea rounded-field px-3 py-2.5 text-carbon focus:outline-none focus:border-guinda focus:bg-white"
        />
        {seleccionado?.hito && seleccionado.hito.asistencias > 0 && (
          <p className="text-xs text-olivo mt-2">
            Ya asistió a {seleccionado.hito.asistencias}. El número no puede quedar por debajo de esa cantidad.
          </p>
        )}
        {error && <p className="text-xs font-bold text-guinda mt-2">{error}</p>}
      </Modal>

      <Modal
        isOpen={Boolean(confirmarBorrado)}
        onClose={() => setConfirmarBorrado(null)}
        title="Eliminar sesiones"
        description={
          confirmarBorrado
            ? `Se quitan las sesiones de ${confirmarBorrado.nombre} que aún no tienen asistencia.`
            : undefined
        }
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmarBorrado(null)} disabled={eliminando}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={eliminar} isLoading={eliminando}>
              Eliminar
            </Button>
          </div>
        }
      >
        <p className="text-sm text-carbon">Esta acción no se puede deshacer.</p>
        {errorBorrado && <p className="text-xs font-bold text-guinda mt-2">{errorBorrado}</p>}
      </Modal>
    </div>
  );
}

function EncabezadoSesiones() {
  return (
    <thead>
      <tr className="bg-[#faf9f6] text-left text-[11px] uppercase tracking-wide text-olivo">
        <th className="px-4 py-3 font-bold">Beneficiario</th>
        <th className="px-4 py-3 font-bold">Sesiones</th>
        <th className="px-4 py-3 font-bold">Asistencias</th>
        <th className="px-4 py-3 font-bold text-right">Acciones</th>
      </tr>
    </thead>
  );
}

/** Filas de relleno con la forma de la tabla real mientras se cargan los beneficiarios. */
function SesionesTablaSkeleton({ filas = 6 }: { filas?: number }) {
  return (
    <table className="w-full text-sm" aria-busy="true" aria-label="Cargando sesiones">
      <EncabezadoSesiones />
      <tbody>
        {Array.from({ length: filas }, (_, i) => (
          <tr key={i} className="border-t border-linea/70 align-top" aria-hidden>
            <td className="px-4 py-3">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-3 w-32 mt-1.5" />
            </td>
            <td className="px-4 py-3">
              <Skeleton className="h-4 w-6" />
              <Skeleton className="h-3 w-16 mt-1.5" />
            </td>
            <td className="px-4 py-3">
              <Skeleton className="h-4 w-6" />
            </td>
            <td className="px-4 py-3">
              <div className="flex justify-end gap-2">
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-8 w-8" />
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
