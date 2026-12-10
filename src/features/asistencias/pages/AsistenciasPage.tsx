import { useState, useMemo, useEffect } from "react";
import { AsistenciasTable } from "../components/AsistenciasTable";
import { BeneficiariosSkeleton, HitosSkeleton, PersonaSeleccionadaSkeleton } from "../components/AsistenciasSkeletons";
import { RegistroAsistenciaModal } from "../components/RegistroAsistenciaModal";
import { EditarFechaSesionModal } from "../components/EditarFechaSesionModal";
import { AgendarFechasModal } from "@/features/hitos/components/AgendarFechasModal";
import { FechasSesionesLista } from "@/features/hitos/components/FechasSesionesLista";
import { Button, Badge } from "@/components/ui";
import {
  Search,
  RefreshCw,
  User,
  Calendar,
  Building2,
  FileText,
  Clock,
  Layers,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  X,
  AlertCircle,
  CheckCircle,
  Upload,
} from "lucide-react";
import { useDebounce } from "@/shared/hooks/useDebounce";
import {
  useGetSesionesQuery,
  useGetSesionesPaginadasQuery,
  useRegistrarSesionMutation,
  useReprogramarFechaSesionMutation,
  useAnularAsistenciaMutation,
} from "../services/asistenciasApi";
import { useGetBeneficiariosQuery } from "@/features/beneficiarios/services/beneficiariosApi";
import {
  useGetHitosAdminQuery,
  useEditarFechasHitoMutation,
} from "@/features/hitos/services/hitosApi";
import type { Beneficiario } from "@/features/beneficiarios/types/beneficiario.types";
import type { PersonaSeleccionada } from "@/features/beneficiarios/utils/rutas";
import type {
  RegistrarSesionPayload,
  SesionAsistencia,
  Asistencia,
  SesionesPaginacion,
} from "../types/asistencia.types";
import type { BeneficiariosPaginacion } from "@/features/beneficiarios/types/beneficiario.types";
import { notify } from "@/shared/notify";

const POR_PAGINA_BENEFICIARIOS = 12;
const POR_PAGINA_SESIONES = 15;

function Paginador({
  paginacion,
  disabled,
  onPrev,
  onNext,
  etiqueta,
}: {
  paginacion?: BeneficiariosPaginacion | SesionesPaginacion;
  disabled?: boolean;
  onPrev: () => void;
  onNext: () => void;
  etiqueta: string;
}) {
  if (!paginacion || paginacion.total <= 0) return null;

  return (
    <div className="bg-white rounded-tile border border-linea/80 shadow-xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-olivo">
      <div>
        Mostrando{" "}
        <strong className="text-carbon">{paginacion.from ?? 0}</strong>
        –
        <strong className="text-carbon">{paginacion.to ?? 0}</strong>
        {" de "}
        <strong className="text-carbon">{paginacion.total}</strong>
        {" "}
        {etiqueta}
        {" · página "}
        <strong className="text-carbon">{paginacion.current_page}</strong>
        {" de "}
        <strong className="text-carbon">{paginacion.last_page}</strong>
      </div>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          onClick={onPrev}
          disabled={paginacion.current_page <= 1 || disabled}
          className="h-8 px-2 text-xs"
        >
          <ChevronLeft className="w-4 h-4 mr-1" />
          Anterior
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onNext}
          disabled={!paginacion.has_more_pages || disabled}
          className="h-8 px-2 text-xs"
        >
          Siguiente
          <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}

export function AsistenciasPage({
  embebida = false,
  personaInicial,
  onSeleccionar,
}: {
  embebida?: boolean;
  /** Beneficiario que se abre seleccionado (llega desde otra pantalla o pestaña). */
  personaInicial?: PersonaSeleccionada | null;
  /** Avisa al contenedor al elegir o quitar un beneficiario, para mantenerlo en las demás pestañas. */
  onSeleccionar?: (beneficiario: Beneficiario | null) => void;
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 300);

  // Beneficiario seleccionado para flujo jerárquico
  const [seleccionManual, setSelectedBeneficiario] =
    useState<Beneficiario | null>(personaInicial?.datos ?? null);

  // Selección automática de la persona recibida; se descarta si el usuario la quita.
  const [autoDescartada, setAutoDescartada] = useState(false);
  const { data: busquedaPersonaInicial, isLoading: cargandoPersonaInicial } = useGetBeneficiariosQuery(
    { q: personaInicial?.dni ?? "", page: 1, limit: 15 },
    { skip: !personaInicial?.dni || Boolean(personaInicial?.datos) || autoDescartada },
  );
  const personaAuto =
    personaInicial && !autoDescartada
      ? busquedaPersonaInicial?.items.find((b) => b.id === personaInicial.id) ?? null
      : null;
  const selectedBeneficiario = seleccionManual ?? personaAuto;

  // Hito seleccionado dentro del beneficiario
  const [selectedHitoId, setSelectedHitoId] = useState<number | null>(null);

  // Modo de vista: "jerarquico" (por persona e hito) o "global" (todas las sesiones)
  const [viewMode, setViewMode] = useState<"jerarquico" | "global">("jerarquico");
  const [paginaBeneficiarios, setPaginaBeneficiarios] = useState(1);
  const [paginaSesiones, setPaginaSesiones] = useState(1);

  // Modales
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditHitoModalOpen, setIsEditHitoModalOpen] = useState(false);
  const [sesionForRegistro, setSesionForRegistro] = useState<
    | (Partial<SesionAsistencia> & {
        personaNombre?: string;
        personaDni?: string;
        hitoNombre?: string;
      })
    | null
  >(null);
  const [sesionForEditFecha, setSesionForEditFecha] =
    useState<SesionAsistencia | null>(null);


  useEffect(() => {
    setPaginaBeneficiarios(1);
    setPaginaSesiones(1);
  }, [debouncedSearch]);

  // 1. Consulta de beneficiarios para búsqueda por Nombre o DNI
  const busquedaLista = debouncedSearch.trim().length >= 2;
  // currentData queda vacío mientras se piden otros argumentos (otra búsqueda o página):
  // ahí se muestra el skeleton; un refresco en segundo plano mantiene los datos visibles.
  const {
    data: listadoBeneficiarios,
    currentData: beneficiariosActuales,
    isFetching: isFetchingBeneficiarios,
  } = useGetBeneficiariosQuery(
    {
      q: debouncedSearch.trim(),
      page: paginaBeneficiarios,
      limit: POR_PAGINA_BENEFICIARIOS,
    },
    { skip: viewMode !== "jerarquico" || !busquedaLista || Boolean(selectedBeneficiario) },
  );
  const beneficiarios = listadoBeneficiarios?.items ?? [];
  const paginacionBeneficiarios = listadoBeneficiarios?.pagination;

  // 2. Consulta de hitos del beneficiario seleccionado
  const {
    data: hitosBeneficiarioData,
    currentData: hitosActuales,
    isFetching: isFetchingHitos,
    refetch: refetchHitos,
  } = useGetHitosAdminQuery(
    selectedBeneficiario ? { persona_id: selectedBeneficiario.id } : undefined,
    { skip: !selectedBeneficiario }
  );
  // Referencia estable: un `= []` por defecto crea un array nuevo en cada
  // render y dispara el useEffect de preselección una y otra vez.
  const hitosBeneficiario = useMemo(() => hitosBeneficiarioData ?? [], [hitosBeneficiarioData]);

  // Pre-seleccionar el primer hito disponible del beneficiario
  useEffect(() => {
    if (hitosBeneficiario.length > 0) {
      const primerHitoValido = hitosBeneficiario.find((h) => h.id !== null);
      if (primerHitoValido?.id) {
        setSelectedHitoId(primerHitoValido.id);
      } else {
        setSelectedHitoId(null);
      }
    } else {
      setSelectedHitoId(null);
    }
  }, [hitosBeneficiario]);

  // 3. Consulta de sesiones filtradas por persona e hito (o globales)
  const queryParams = useMemo(() => {
    if (viewMode === "jerarquico" && selectedBeneficiario) {
      return {
        persona_id: selectedBeneficiario.id,
        hito_id: selectedHitoId ?? undefined,
      };
    }
    return undefined;
  }, [viewMode, selectedBeneficiario, selectedHitoId]);

  const {
    data: sesionesHito = [],
    currentData: sesionesHitoActuales,
    isLoading: isLoadingSesionesHito,
    isFetching: isFetchingSesionesHito,
    refetch: refetchSesionesHito,
  } = useGetSesionesQuery(queryParams, {
    skip: viewMode !== "jerarquico" || !selectedBeneficiario,
  });

  const {
    data: listadoSesiones,
    currentData: sesionesGlobalActuales,
    isLoading: isLoadingSesionesGlobal,
    isFetching: isFetchingSesionesGlobal,
    refetch: refetchSesionesGlobal,
  } = useGetSesionesPaginadasQuery(
    {
      q: debouncedSearch.trim() || undefined,
      page: paginaSesiones,
      limit: POR_PAGINA_SESIONES,
    },
    { skip: viewMode !== "global" },
  );

  const sesiones = viewMode === "global" ? (listadoSesiones?.items ?? []) : sesionesHito;
  const isFetchingSesiones = viewMode === "global" ? isFetchingSesionesGlobal : isFetchingSesionesHito;
  const isLoadingSesiones =
    (viewMode === "global" ? isLoadingSesionesGlobal : isLoadingSesionesHito) ||
    (isFetchingSesiones && !(viewMode === "global" ? sesionesGlobalActuales : sesionesHitoActuales));
  const cargandoBeneficiarios = isFetchingBeneficiarios && !beneficiariosActuales;
  const cargandoHitos = isFetchingHitos && !hitosActuales;
  const refetchSesiones = viewMode === "global" ? refetchSesionesGlobal : refetchSesionesHito;
  const paginacionSesiones = listadoSesiones?.pagination;

  const [registrarSesion, { isLoading: isRegistering }] =
    useRegistrarSesionMutation();

  const [reprogramarFechaSesion, { isLoading: isReprogramando }] =
    useReprogramarFechaSesionMutation();

  const [editarFechasHito, { isLoading: isEditandoHitoFechas }] =
    useEditarFechasHitoMutation();
  const [anularAsistencia] = useAnularAsistenciaMutation();
  const [eliminandoId, setEliminandoId] = useState<number | null>(null);

  const showNotification = (msg: string, error = false) => {
    if (error) notify.error(msg);
    else notify.success(msg);
  };

  const handleRegistrar = async (payload: RegistrarSesionPayload) => {
    await registrarSesion(payload).unwrap();
    showNotification("Marcación y prueba registradas exitosamente en el servidor.");
  };

  const handleReprogramarFecha = async ({ id, fecha }: { id: number; fecha: string }) => {
    await reprogramarFechaSesion({ id, fecha }).unwrap();
    showNotification(`Fecha de la sesión #${id} actualizada exitosamente a ${fecha}.`);
  };

  const handleEliminarAsistencia = async (sesion: Asistencia) => {
    setEliminandoId(sesion.id);
    try {
      await anularAsistencia(sesion.id).unwrap();
      showNotification(
        `Se eliminó la asistencia de la sesión #${sesion.numero || sesion.id}. La fecha queda disponible para subir la prueba de nuevo.`,
      );
    } catch (err: unknown) {
      const data = (err as { data?: { message?: string; mensaje?: string } })?.data;
      showNotification(data?.message || data?.mensaje || "No se pudo eliminar la asistencia.", true);
    } finally {
      setEliminandoId(null);
    }
  };

  const handleSaveHitoFechas = async ({ id, fechas }: { id: number; fechas: string[] }) => {
    await editarFechasHito({ id, fechas }).unwrap();
    showNotification(`Fechas del hito #${id} actualizadas exitosamente (${fechas.length} sesiones).`);
  };

  // Hito activo actualmente seleccionado
  const currentHito = useMemo(() => {
    return hitosBeneficiario.find((h) => h.id === selectedHitoId) || null;
  }, [hitosBeneficiario, selectedHitoId]);

  // Sesiones asistidas vs totales del hito seleccionado
  const sesionesTotalesHito =
    currentHito?.sesiones_totales || currentHito?.sesiones_requeridas || sesiones.length;
  const sesionesAsistidasHito = sesiones.filter((s) => s.asistio).length;
  const porcentajeAvanceHito =
    sesionesTotalesHito > 0
      ? Math.min(100, Math.round((sesionesAsistidasHito / sesionesTotalesHito) * 100))
      : 0;

  const handleSelectBeneficiario = (b: Beneficiario) => {
    setSelectedBeneficiario(b);
    setSearchTerm("");
    setViewMode("jerarquico");
    onSeleccionar?.(b);
  };

  const handleClearBeneficiario = () => {
    setSelectedBeneficiario(null);
    setAutoDescartada(true);
    setSelectedHitoId(null);
    onSeleccionar?.(null);
  };

  const handleOpenRegistrarGeneral = () => {
    setSesionForRegistro(
      selectedBeneficiario
        ? {
            persona_id: selectedBeneficiario.id,
            hito_id: selectedHitoId ?? undefined,
            personaNombre: selectedBeneficiario.nombre,
            personaDni: selectedBeneficiario.dni,
            hitoNombre: currentHito?.nombre,
          }
        : null
    );
    setIsModalOpen(true);
  };

  const handleMarcarSesionFila = (sesion: Asistencia) => {
    setSesionForRegistro({
      ...sesion,
      persona_id: sesion.persona_id || selectedBeneficiario?.id,
      hito_id: sesion.hito_id || selectedHitoId || undefined,
      numero: sesion.numero,
      fecha: sesion.fecha,
      tipo: sesion.tipo || "presencial",
      personaNombre: sesion.beneficiarioNombre || selectedBeneficiario?.nombre,
      personaDni: sesion.beneficiarioDni || selectedBeneficiario?.dni,
      hitoNombre: sesion.hitoNombre || currentHito?.nombre,
    });
    setIsModalOpen(true);
  };

  const handleEditarFechaFila = (sesion: Asistencia) => {
    setSesionForEditFecha(sesion);
  };

  return (
    <div className="space-y-6">

      {/* Cabecera Principal */}
      <div className="bg-white p-5 rounded-tile border border-linea/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {!embebida && (
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-guinda text-white flex items-center justify-center font-bold text-xs shadow-xs">
              <CheckCircle className="w-4 h-4" />
            </div>
            <h2 className="text-xl font-black text-carbon tracking-tight">
              Control y Registro de Asistencias
            </h2>
          </div>
          <p className="text-xs text-olivo">
            Busca por Nombre o DNI, modifica las fechas de las sesiones y sube comprobantes de asistencia válidos para asistentes y jueces.
          </p>
        </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {/* Selector de Modo */}
          <div className="flex items-center bg-suave/80 p-1 rounded-field border border-linea text-xs" data-tour="asistencias-modo">
            <button
              type="button"
              aria-pressed={viewMode === "jerarquico"}
              onClick={() => {
                setViewMode("jerarquico");
                setPaginaBeneficiarios(1);
              }}
              className={`px-3 py-1.5 rounded-md font-bold transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === "jerarquico"
                  ? "bg-white text-carbon shadow-xs"
                  : "text-olivo hover:text-carbon"
              }`}
            >
              <User className="w-3.5 h-3.5" />
              Por Beneficiario
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "global"}
              onClick={() => {
                setViewMode("global");
                setPaginaSesiones(1);
              }}
              className={`px-3 py-1.5 rounded-md font-bold transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === "global"
                  ? "bg-white text-carbon shadow-xs"
                  : "text-olivo hover:text-carbon"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Todas las Sesiones
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              refetchSesiones();
              if (selectedBeneficiario) refetchHitos();
            }}
            isLoading={isFetchingSesiones || isFetchingHitos}
            leftIcon={<RefreshCw className="w-3.5 h-3.5 text-olivo" />}
          >
            Refrescar
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenRegistrarGeneral}
            data-tour="asistencias-marcar"
            leftIcon={<Upload className="w-4 h-4" />}
            className="font-bold shadow-xs bg-[#562599] hover:bg-[#471e7f] text-white"
          >
            Marcar asistencia
          </Button>
        </div>
      </div>

      {/* Flujo 1: Búsqueda y Selección por Beneficiario */}
      {viewMode === "jerarquico" && (
        <div className="space-y-4">
          {!selectedBeneficiario && cargandoPersonaInicial ? (
            <PersonaSeleccionadaSkeleton />
          ) : !selectedBeneficiario ? (
            /* Buscador de Persona por Nombre o DNI */
            <div className="bg-white p-5 rounded-tile border border-linea/80 shadow-xs space-y-4" data-tour="asistencias-buscar">
              <div className="space-y-1">
                <h4 className="text-sm font-extrabold text-carbon flex items-center gap-2">
                  <Search className="w-4 h-4 text-guinda" />
                  1. Buscar Beneficiario (por Nombre o DNI)
                </h4>
                <p className="text-xs text-olivo">
                  Ingresa el nombre o documento para consultar sus hitos y sesiones asociadas:
                </p>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-olivo/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Escribe el nombre o DNI (ej: Ana, Arturo, 73134656)..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full text-sm font-medium bg-suave/80 border border-linea rounded-field pl-10 pr-4 py-2.5 text-carbon placeholder:text-carbon/40 focus:outline-none focus:border-guinda focus:bg-white transition"
                  autoFocus
                />
              </div>

              {/* Lista de Resultados de Beneficiarios */}
              <div className="pt-2">
                <div className="flex items-center justify-between pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-olivo">
                    Beneficiarios encontrados ({paginacionBeneficiarios?.total ?? beneficiarios.length})
                  </span>
                  {isFetchingBeneficiarios && (
                    <span className="text-xs text-olivo italic animate-pulse">
                      Buscando...
                    </span>
                  )}
                </div>

                <div
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3"
                  aria-busy={cargandoBeneficiarios}
                >
                  {cargandoBeneficiarios && <BeneficiariosSkeleton />}
                  {!cargandoBeneficiarios && beneficiarios.map((b) => (
                    <div
                      key={b.id}
                      onClick={() => handleSelectBeneficiario(b)}
                      className="p-3.5 rounded-tile bg-white border border-linea/80 hover:border-guinda/60 hover:shadow-sm cursor-pointer transition flex flex-col justify-between group"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-extrabold text-sm text-carbon group-hover:text-guinda transition">
                            {b.nombre}
                          </span>
                          <span className="font-mono text-[11px] font-bold text-olivo bg-suave px-1.5 py-0.5 rounded border border-linea/60 shrink-0">
                            DNI: {b.dni}
                          </span>
                        </div>

                        <div className="text-[11px] text-olivo space-y-0.5">
                          {b.expediente && (
                            <div className="flex items-center gap-1.5 truncate">
                              <FileText className="w-3 h-3 text-guinda shrink-0" />
                              <span className="font-mono font-medium truncate">{b.expediente}</span>
                            </div>
                          )}
                          {b.juzgado && (
                            <div className="flex items-center gap-1.5 truncate">
                              <Building2 className="w-3 h-3 text-olivo shrink-0" />
                              <span className="truncate">{b.juzgado}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-linea/60 flex items-center justify-between text-xs">
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          {b.seguimiento || "En curso"}
                        </span>
                        <span className="text-xs font-bold text-guinda flex items-center gap-1 group-hover:translate-x-0.5 transition">
                          Ver Hitos <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  ))}

                  {beneficiarios.length === 0 && !isFetchingBeneficiarios && (
                    <div className="col-span-full p-8 text-center bg-suave/40 rounded-tile border border-linea text-xs text-olivo">
                      {busquedaLista
                        ? `No se encontraron beneficiarios con "${searchTerm}". Intenta con otro nombre o DNI.`
                        : "Escribe al menos 2 caracteres del nombre o del DNI para buscar."}
                    </div>
                  )}
                </div>
                <Paginador
                  paginacion={paginacionBeneficiarios}
                  disabled={isFetchingBeneficiarios}
                  etiqueta="beneficiarios"
                  onPrev={() => setPaginaBeneficiarios((actual) => Math.max(1, actual - 1))}
                  onNext={() => setPaginaBeneficiarios((actual) => actual + 1)}
                />
              </div>
            </div>
          ) : (
            /* Persona Seleccionada y sus Hitos */
            <div className="space-y-4">
              {/* Tarjeta del Beneficiario Seleccionado */}
              <div className="bg-white p-4 rounded-tile border border-linea/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-full bg-guinda/10 text-guinda flex items-center justify-center font-bold text-base shrink-0 border border-guinda/20">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-base font-black text-carbon">
                        {selectedBeneficiario.nombre}
                      </h3>
                      <span className="font-mono text-xs font-bold text-olivo bg-suave px-2 py-0.5 rounded border border-linea/60">
                        DNI: {selectedBeneficiario.dni}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-olivo">
                      {selectedBeneficiario.expediente && (
                        <span className="flex items-center gap-1 font-mono">
                          <FileText className="w-3 h-3 text-guinda" />
                          {selectedBeneficiario.expediente}
                        </span>
                      )}
                      {selectedBeneficiario.juzgado && (
                        <span className="flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-olivo" />
                          {selectedBeneficiario.juzgado}
                        </span>
                      )}
                      {selectedBeneficiario.telefono && (
                        <span>Tel: {selectedBeneficiario.telefono}</span>
                      )}
                    </div>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearBeneficiario}
                  leftIcon={<X className="w-3.5 h-3.5 text-olivo" />}
                  className="font-bold shrink-0 self-end md:self-center"
                >
                  Cambiar Beneficiarioss
                </Button>
              </div>

              {/* Selector de Hitos del Beneficiario */}
              <div className="bg-white p-4 rounded-tile border border-linea/80 shadow-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-carbon flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-guinda" />
                    2. Seleccionar Hito de Control ({hitosBeneficiario.length})
                  </h4>
                  {isFetchingHitos && (
                    <span className="text-xs text-olivo italic animate-pulse">
                      Cargando hitos...
                    </span>
                  )}
                </div>

                {cargandoHitos ? (
                  <HitosSkeleton />
                ) : hitosBeneficiario.length === 0 ? (
                  <div className="p-6 rounded-field bg-amber-700 border border-amber-900 text-white text-xs flex items-center gap-2 shadow-sm">
                    <AlertCircle className="w-4 h-4 text-white shrink-0" />
                    <span>Este beneficiario aún no tiene fechas de hitos ni sesiones programadas.</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {hitosBeneficiario.map((hito) => {
                      const isSelected = selectedHitoId === hito.id;
                      return (
                        <button
                          key={hito.id ?? `hito-${hito.persona_id}`}
                          onClick={() => hito.id && setSelectedHitoId(hito.id)}
                          className={`p-3.5 rounded-tile border text-left transition flex flex-col justify-between cursor-pointer ${
                            isSelected
                              ? "bg-guinda/5 border-guinda shadow-xs ring-1 ring-guinda"
                              : "bg-white border-linea hover:border-linea/80 hover:bg-suave/40"
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-extrabold text-sm text-carbon">
                                {hito.nombre || `Hito #${hito.id}`}
                              </span>
                              <Badge
                                variant={
                                  hito.revision === "valida"
                                    ? "success"
                                    : hito.revision === "observada"
                                    ? "danger"
                                    : "warning"
                                }
                              >
                                {hito.revision}
                              </Badge>
                            </div>

                            <p className="text-xs text-olivo mt-1 flex items-center gap-1">
                              <Clock className="w-3 h-3 text-guinda" />
                              Fecha límite: <strong>{hito.fecha_hito || hito.fecha || "No definida"}</strong>
                            </p>
                          </div>

                          <div className="mt-3 pt-2 border-t border-linea/60 flex items-center justify-between text-xs">
                            <span className="font-semibold text-carbon">
                              {hito.sesiones_requeridas || hito.sesiones_totales || 0} sesiones requeridas
                            </span>
                            <span className="font-bold text-guinda">
                              {hito.asistencias_count || hito.sesiones_completadas || 0} asistidas
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Resumen de Asistencia del Hito Seleccionado con Botón para Modificar Fechas */}
                {currentHito && (
                  <div className="p-4 rounded-field bg-suave/60 border border-linea space-y-3 mt-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div>
                        <span className="font-extrabold text-sm text-carbon block">
                          {currentHito.nombre || `Hito #${currentHito.id}`} — Avance: {sesionesAsistidasHito} de {sesionesTotalesHito} sesiones asistidas ({porcentajeAvanceHito}%)
                        </span>
                        <span className="text-[11px] font-semibold text-olivo">
                          Estado: <strong className="text-carbon uppercase">{currentHito.estado}</strong> | Revisión: <strong className="text-carbon uppercase">{currentHito.revision}</strong>
                        </span>
                      </div>

                    </div>

                    <FechasSesionesLista
                      requeridas={Number(currentHito.sesiones_requeridas || currentHito.sesiones_totales || sesiones.length)}
                      sesiones={(sesiones.length >= (currentHito.sesiones?.length || 0) ? sesiones : currentHito.sesiones || []).map((sesion) => ({
                        id: sesion.id,
                        numero: sesion.numero,
                        fecha: sesion.fecha,
                        asistio: Boolean(sesion.asistio),
                      }))}
                      onProgramar={() => setIsEditHitoModalOpen(true)}
                    />

                    <div className="w-full h-2.5 bg-linea/50 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          porcentajeAvanceHito >= 100
                            ? "bg-emerald-600"
                            : porcentajeAvanceHito >= 50
                            ? "bg-guinda"
                            : "bg-amber-600"
                        }`}
                        style={{ width: `${Math.min(100, Math.max(porcentajeAvanceHito, 4))}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Lista Detallada de Sesiones del Hito */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-extrabold text-carbon flex items-center gap-2">
                    <Layers className="w-4 h-4 text-guinda" />
                    3. Sesiones del Hito y Estado de Asistencia ({sesiones.length})
                  </h4>
                  {isFetchingSesiones && (
                    <span className="text-xs text-olivo italic animate-pulse">
                      Actualizando sesiones...
                    </span>
                  )}
                </div>

                <div className="bg-white rounded-tile border border-linea/80 shadow-xs overflow-hidden">
                  <AsistenciasTable
                    asistencias={sesiones}
                    isLoading={isLoadingSesiones}
                    eliminandoId={eliminandoId}
                    onMarcarSesion={handleMarcarSesionFila}
                    onEditarFecha={handleEditarFechaFila}
                    onEliminarAsistencia={handleEliminarAsistencia}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Flujo 2: Vista Global de Todas las Sesiones */}
      {viewMode === "global" && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-tile border border-linea/80 shadow-xs space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-olivo/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Filtrar todas las sesiones por nombre de beneficiario o DNI..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs font-semibold bg-suave/80 border border-linea rounded-field pl-10 pr-4 py-2.5 text-carbon placeholder:text-carbon/40 focus:outline-none focus:border-guinda focus:bg-white transition"
              />
            </div>
          </div>

          <div className="bg-white rounded-tile border border-linea/80 shadow-xs overflow-hidden">
            <AsistenciasTable
              asistencias={sesiones}
              isLoading={isLoadingSesiones}
              eliminandoId={eliminandoId}
              onMarcarSesion={handleMarcarSesionFila}
              onEditarFecha={handleEditarFechaFila}
              onEliminarAsistencia={handleEliminarAsistencia}
            />
          </div>
          <Paginador
            paginacion={paginacionSesiones}
            disabled={isFetchingSesiones}
            etiqueta="sesiones"
            onPrev={() => setPaginaSesiones((actual) => Math.max(1, actual - 1))}
            onNext={() => setPaginaSesiones((actual) => actual + 1)}
          />
        </div>
      )}

      {/* Modal de Marcación de Asistencia y Subida de Pruebas */}
      <RegistroAsistenciaModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSesionForRegistro(null);
        }}
        initialData={sesionForRegistro}
        onRegistrar={handleRegistrar}
        isLoading={isRegistering}
      />

      {/* Modal para Modificar Fecha de una Sesión Individual */}
      <EditarFechaSesionModal
        isOpen={Boolean(sesionForEditFecha)}
        onClose={() => setSesionForEditFecha(null)}
        sesion={sesionForEditFecha}
        onSave={handleReprogramarFecha}
        isLoading={isReprogramando}
      />

      {/* Modal para Modificar Fechas del Hito Completo */}
      {currentHito && (
        <AgendarFechasModal
          isOpen={isEditHitoModalOpen}
          onClose={() => setIsEditHitoModalOpen(false)}
          hito={currentHito}
          onAgendar={async () => {}}
          onEditarFechas={handleSaveHitoFechas}
          isLoading={isEditandoHitoFechas}
        />
      )}
    </div>
  );
}

export default AsistenciasPage;
