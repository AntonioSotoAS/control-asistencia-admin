import { useState, useMemo, useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import { BeneficiarioFilter } from "../components/BeneficiarioFilter";
import { BeneficiariosTable } from "../components/BeneficiariosTable";
import { BeneficiarioDetalleModal } from "../components/BeneficiarioDetalleModal";
import { ReporteHitoModal } from "@/features/hitos/components/ReporteHitoModal";
import { HitosSesionesPanel } from "@/features/hitos/components/HitosSesionesPanel";
import { useGetBeneficiariosQuery } from "../services/beneficiariosApi";
import type { Beneficiario } from "../types/beneficiario.types";
import { PersonaUsuarioModal } from "@/features/personas/components/PersonaUsuarioModal";
import { AsistenciasPage } from "@/features/asistencias/pages/AsistenciasPage";
import { JustificacionesPage } from "@/features/justificaciones/pages/JustificacionesPage";
import { useGetJustificacionesQuery } from "@/features/justificaciones/services/justificacionesApi";
import { Button } from "@/components/ui";
import {
  guardarSeleccion,
  leerSeleccionGuardada,
  type PersonaSeleccionada,
  type SeccionBeneficiarios,
} from "../utils/rutas";
import {
  Users,
  Clock,
  AlertTriangle,
  CheckCircle2,
  UserPlus,
  CalendarCheck2,
  FileCheck2,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  GraduationCap,
  UserCheck,
  X,
} from "lucide-react";
import { notify } from "@/shared/notify";
import { useAppSelector } from "@/app/hooks";
import {
  iniciarTutorialBeneficiarios,
  marcarTutorialVisto,
  tutorialYaVisto,
} from "../tutorial/tutorialBeneficiarios";

const POR_PAGINA = 15;

function seccionDesdeUrl(valor: string | null): SeccionBeneficiarios {
  // "hitos" se mantiene por compatibilidad con enlaces anteriores.
  if (valor === "hitos") return "sesiones";
  if (valor === "sesiones" || valor === "asistencias" || valor === "justificaciones") return valor;
  return "padron";
}

const fallbackBeneficiarios: Beneficiario[] = [
  {
    id: 1,
    nombre: "Ana García",
    dni: "45821376",
    email: "ana.garcia@example.com",
    telefono: "987412650",
    expediente: "00128-2025-0-2501-JR-FT-02",
    juzgado: "Segundo Juzgado de Familia Transitorio del Santa",
    seguimiento: "en_curso",
    consentimiento_aceptado: true,
    consentimiento_fecha: "2026-01-15T10:00:00Z",
    usuario: {
      id: 2,
      identificador: "45821376",
      rol: "beneficiario",
      estado: "activo",
    },
    hito: {
      id: 1,
      titulo: "Sesiones de Orientación y Control",
      fecha: "2026-03-30",
      sesiones_requeridas: 6,
      asistencias: 4,
      progreso: 67,
      completado: false,
      revision: null,
      estado: "activo",
    },
  },
  {
    id: 2,
    nombre: "Carlos Alberto Mendoza",
    dni: "41982314",
    email: "carlos.mendoza@gmail.com",
    telefono: "981234567",
    expediente: "00245-2025-0-2501-JR-FT-01",
    juzgado: "Primer Juzgado de Familia del Santa",
    seguimiento: "alerta",
    consentimiento_aceptado: true,
    consentimiento_fecha: "2026-01-20T11:30:00Z",
    usuario: {
      id: 3,
      identificador: "41982314",
      rol: "beneficiario",
      estado: "activo",
    },
    hito: {
      id: 2,
      titulo: "Terapia Reeducativa Familiar",
      fecha: "2026-03-15",
      sesiones_requeridas: 8,
      asistencias: 2,
      progreso: 25,
      completado: false,
      revision: "Alerta emitida por inasistencia en la 3ra fecha.",
      estado: "activo",
    },
  },
  {
    id: 3,
    nombre: "Rosa Elena Palacios",
    dni: "47291038",
    email: "rosa.palacios@outlook.com",
    telefono: "993821049",
    expediente: "00312-2025-0-2501-JR-FT-03",
    juzgado: "Tercer Juzgado de Familia Subespecializado",
    seguimiento: "cumple",
    consentimiento_aceptado: true,
    consentimiento_fecha: "2026-02-01T09:00:00Z",
    usuario: {
      id: 4,
      identificador: "47291038",
      rol: "beneficiario",
      estado: "activo",
    },
    hito: {
      id: 3,
      titulo: "Programa de Atención Psicológica",
      fecha: "2026-04-10",
      sesiones_requeridas: 5,
      asistencias: 5,
      progreso: 100,
      completado: true,
      revision: "Hito cumplido satisfactoriamente.",
      estado: "activo",
    },
  },
  {
    id: 4,
    nombre: "Luis Fernando Quispe",
    dni: "43928172",
    email: null,
    telefono: "965412398",
    expediente: "00409-2025-0-2501-JR-FT-02",
    juzgado: "Segundo Juzgado de Familia Transitorio del Santa",
    seguimiento: "incumplimiento",
    consentimiento_aceptado: false,
    usuario: {
      id: 5,
      identificador: "43928172",
      rol: "beneficiario",
      estado: "inactivo",
    },
    hito: {
      id: 4,
      titulo: "Hito de Verificación Judicial",
      fecha: "2026-02-28",
      sesiones_requeridas: 6,
      asistencias: 1,
      progreso: 17,
      completado: false,
      revision: "Informe de incumplimiento remitido al juzgado.",
      estado: "activo",
    },
  },
];

export function BeneficiariosPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  // Beneficiario seleccionado: vive en la URL (persona + dni) y se mantiene en las 4 pestañas.
  // Si se vuelve a la pantalla desde el menú (URL sin persona), se recupera la última selección.
  const [guardada, setGuardada] = useState(() =>
    searchParams.get("persona") ? null : leerSeleccionGuardada(),
  );
  const [datosSeleccion, setDatosSeleccion] = useState<Beneficiario | null>(null);
  const personaParam = searchParams.get("persona") ?? (guardada ? String(guardada.id) : null);
  const personaId = personaParam && Number(personaParam) > 0 ? Number(personaParam) : null;
  const personaDni = searchParams.get("dni") || (searchParams.get("persona") ? "" : guardada?.dni ?? "");
  const personaFoco: PersonaSeleccionada | null = personaId
    ? {
        id: personaId,
        dni: personaDni,
        datos: datosSeleccion?.id === personaId ? datosSeleccion : undefined,
      }
    : null;

  // Lleva a la URL la selección recuperada, para que las pestañas y los enlaces la conserven.
  useEffect(() => {
    if (!guardada || searchParams.get("persona")) return;
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("persona", String(guardada.id));
      if (guardada.dni) next.set("dni", guardada.dni);
      return next;
    }, { replace: true });
  }, [guardada, searchParams, setSearchParams]);

  const initialQ = searchParams.get("q") || personaDni;
  // Solo un id que llega en la URL abre la ficha al entrar (una vez).
  const [initialId] = useState(() => searchParams.get("id") || searchParams.get("persona"));
  const seccion = seccionDesdeUrl(searchParams.get("seccion"));

  const [searchTerm, setSearchTerm] = useState(initialQ);
  const [debouncedSearch, setDebouncedSearch] = useState(initialQ);
  const [seguimientoFilter, setSeguimientoFilter] = useState("TODOS");
  const [estadoFilter, setEstadoFilter] = useState("TODOS");
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState<number | null>(
    initialId ? Number(initialId) : null,
  );
  const [selectedHitoIdForReporte, setSelectedHitoIdForReporte] =
    useState<number | null>(null);
  const [registrarAbierto, setRegistrarAbierto] = useState(false);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage((actual) => (searchTerm === debouncedSearch ? actual : 1));
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (searchTerm) next.set("q", searchTerm);
        else next.delete("q");
        return next;
      }, { replace: true });
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm, debouncedSearch, setSearchParams]);

  const {
    data: apiData,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetBeneficiariosQuery(
    {
      q: debouncedSearch,
      seguimiento: seguimientoFilter,
      estado: estadoFilter,
      page,
      limit: POR_PAGINA,
    },
    { skip: seccion !== "padron" },
  );

  const { data: bandeja = [] } = useGetJustificacionesQuery();
  const pendientes = bandeja.filter((item) => {
    const estado = (item.estado || "ENVIADA").toUpperCase();
    return estado === "PENDIENTE" || estado === "ENVIADA";
  }).length;

  // Nombre de la persona seleccionada para el aviso superior (comparte caché con las pestañas).
  const { data: personaBusqueda } = useGetBeneficiariosQuery(
    { q: personaDni, page: 1, limit: 15 },
    { skip: !personaFoco || !personaDni },
  );
  const personaSeleccionada = personaFoco
    ? personaFoco.datos ?? personaBusqueda?.items.find((b) => b.id === personaFoco.id) ?? null
    : null;

  /**
   * Deja al beneficiario seleccionado en las 4 pestañas.
   * `filtrarPadron`: al elegirlo en otra pestaña, el padrón también lo muestra a él.
   */
  const seleccionarPersona = (b: Beneficiario, filtrarPadron = false) => {
    const dni = b.dni && b.dni !== "—" ? b.dni : "";
    setDatosSeleccion(b);
    setGuardada(null);
    guardarSeleccion({ id: b.id, dni });
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("persona", String(b.id));
      if (dni) next.set("dni", dni);
      else next.delete("dni");
      next.delete("id");
      return next;
    }, { replace: true });
    if (filtrarPadron && dni) setSearchTerm(dni);
  };

  const quitarSeleccion = () => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      ["persona", "dni", "id", "q"].forEach((k) => next.delete(k));
      return next;
    }, { replace: true });
    setGuardada(null);
    setDatosSeleccion(null);
    guardarSeleccion(null);
    setSelectedId(null);
    setSearchTerm("");
  };

  const cambiarSeccion = (siguiente: SeccionBeneficiarios) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (siguiente === "padron") next.delete("seccion");
      else next.set("seccion", siguiente);
      return next;
    }, { replace: true });
  };

  // ---- Tutorial (driver.js) ----
  // El tour lee la pestaña actual desde un ref para no quedar con un valor viejo.
  const seccionRef = useRef(seccion);
  const cambiarSeccionRef = useRef(cambiarSeccion);
  useEffect(() => {
    seccionRef.current = seccion;
    cambiarSeccionRef.current = cambiarSeccion;
  });
  const tourRef = useRef<ReturnType<typeof iniciarTutorialBeneficiarios> | null>(null);

  const iniciarTutorial = () => {
    tourRef.current?.destroy();
    setSelectedId(null);
    tourRef.current = iniciarTutorialBeneficiarios({
      seccionActual: () => seccionRef.current,
      cambiarSeccion: (s) => cambiarSeccionRef.current(s),
      onFin: () => {
        marcarTutorialVisto();
        tourRef.current = null;
      },
    });
  };

  // Primera visita de un asistente: el tutorial se abre solo una vez.
  const rol = useAppSelector((state) => state.auth.user?.rol);
  const autoIniciado = useRef(false);
  useEffect(() => {
    if (autoIniciado.current || rol !== "asistente" || tutorialYaVisto()) return;
    if (seccion !== "padron" || isLoading) return;
    const timer = window.setTimeout(() => {
      autoIniciado.current = true;
      iniciarTutorial();
    }, 600);
    return () => window.clearTimeout(timer);
  }, [rol, seccion, isLoading]);

  // Cerrar el tour si se sale de la pantalla.
  useEffect(() => () => tourRef.current?.destroy(), []);

  // Fallback data when API has no entries or during disconnected development
  const beneficiariesList: Beneficiario[] = useMemo(() => {
    if (apiData) return apiData.items;
    if (!isError) return [];

    return fallbackBeneficiarios.filter((b) => {
      const matchQ =
        !debouncedSearch.trim() ||
        b.nombre.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        b.dni.includes(debouncedSearch) ||
        (b.expediente || "").toLowerCase().includes(debouncedSearch.toLowerCase());

      const matchSeguimiento =
        seguimientoFilter === "TODOS" || b.seguimiento === seguimientoFilter;

      const matchEstado =
        estadoFilter === "TODOS" || b.usuario?.estado === estadoFilter;

      return matchQ && matchSeguimiento && matchEstado;
    });
  }, [apiData, isError, debouncedSearch, seguimientoFilter, estadoFilter]);

  const selectedBeneficiario = useMemo(
    () => beneficiariesList.find((item) => item.id === selectedId) ?? null,
    [beneficiariesList, selectedId],
  );

  // El detalle se abre una sola vez al llegar con un id; cerrarlo no lo vuelve a abrir.
  const detalleInicialAbierto = useRef(false);
  useEffect(() => {
    if (detalleInicialAbierto.current || seccion !== "padron") return;
    if (!initialId || beneficiariesList.length === 0) return;
    const target = beneficiariesList.find((item) => String(item.id) === initialId);
    if (target) {
      detalleInicialAbierto.current = true;
      setSelectedId(target.id);
    }
  }, [initialId, beneficiariesList, seccion]);

  const paginacion = apiData?.pagination;
  const resumenGuardado = useRef(apiData?.resumen);
  if (apiData?.resumen) resumenGuardado.current = apiData.resumen;
  const resumenActual = apiData?.resumen ?? resumenGuardado.current;
  const stats = useMemo(() => {
    if (resumenActual) {
      return {
        total: resumenActual.total,
        enCurso: resumenActual.en_curso,
        alertas: resumenActual.alertas,
        cumplen: resumenActual.cumplen,
      };
    }
    const total = beneficiariesList.length;
    const enCurso = beneficiariesList.filter((b) => b.seguimiento === "en_curso").length;
    const alertas = beneficiariesList.filter(
      (b) => b.seguimiento === "alerta" || b.seguimiento === "incumplimiento",
    ).length;
    const cumplen = beneficiariesList.filter(
      (b) => b.seguimiento === "cumple" || b.seguimiento === "culminado",
    ).length;
    return { total, enCurso, alertas, cumplen };
  }, [resumenActual, beneficiariesList]);

  return (
    <div className="space-y-6">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-carbon tracking-tight">
            Beneficiarios
          </h2>
          <p className="text-xs text-olivo mt-0.5">
            Padrón, sesiones, asistencias y justificaciones del mismo expediente.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            onClick={iniciarTutorial}
            leftIcon={<GraduationCap className="w-4 h-4" />}
            className="font-bold"
            data-tour="tutorial"
          >
            Ver tutorial
          </Button>
          {seccion === "padron" && (
            <Button
              variant="primary"
              onClick={() => setRegistrarAbierto(true)}
              leftIcon={<UserPlus className="w-4 h-4 text-white" />}
              className="bg-[#562599] hover:bg-[#471e7f] text-white font-bold"
              data-tour="agregar-beneficiario"
            >
              Agregar beneficiario
            </Button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 border-b border-linea overflow-x-auto" data-tour="pestanas">
        {(
          [
            { id: "padron", label: "Padrón", icon: Users },
            { id: "sesiones", label: "Sesiones", icon: CalendarDays },
            { id: "asistencias", label: "Asistencias", icon: CalendarCheck2 },
            { id: "justificaciones", label: "Justificaciones", icon: FileCheck2 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const activa = seccion === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-tour={`tab-${tab.id}`}
              onClick={() => cambiarSeccion(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold border-b-2 -mb-px transition ${
                activa
                  ? "border-guinda text-guinda"
                  : "border-transparent text-olivo hover:text-carbon"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
              {tab.id === "justificaciones" && pendientes > 0 && (
                <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-amber-700 text-white">
                  {pendientes}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {personaFoco && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-tile border border-guinda/30 bg-guinda/5 text-sm">
          <div className="flex items-center gap-2 min-w-0">
            <UserCheck className="w-4 h-4 text-guinda shrink-0" />
            <span className="text-olivo shrink-0">Beneficiario seleccionado:</span>
            <strong className="text-carbon truncate">
              {personaSeleccionada?.nombre ?? `#${personaFoco.id}`}
            </strong>
            {personaFoco.dni && (
              <span className="font-mono text-xs text-olivo shrink-0">DNI {personaFoco.dni}</span>
            )}
          </div>
          <button
            type="button"
            onClick={quitarSeleccion}
            className="inline-flex items-center gap-1 text-xs font-bold text-guinda hover:underline cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            Ver todos
          </button>
        </div>
      )}

      {seccion === "sesiones" && (
        <HitosSesionesPanel
          key={personaFoco?.id ?? "todos"}
          personaInicial={personaFoco}
          onSeleccionar={(b) => seleccionarPersona(b, true)}
          onAviso={(mensaje) => {
            notify.success(mensaje);
          }}
        />
      )}
      {seccion === "asistencias" && (
        <AsistenciasPage
          key={personaFoco?.id ?? "todos"}
          embebida
          personaInicial={personaFoco}
          onSeleccionar={(b) => (b ? seleccionarPersona(b, true) : quitarSeleccion())}
        />
      )}
      {seccion === "justificaciones" && (
        <JustificacionesPage
          key={personaFoco?.id ?? "todos"}
          embebida
          busquedaInicial={personaFoco?.dni}
        />
      )}

      {seccion === "padron" && (
      <>
      {/* KPI Overview Pills */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2" data-tour="indicadores">
        <div className="bg-white px-3 py-2.5 rounded-tile border border-linea/80 flex items-center gap-2.5">
          <Users className="w-4 h-4 text-guinda shrink-0" />
          <div>
            <span className="text-[10px] font-bold text-olivo uppercase block leading-tight">Padrón</span>
            <span className="text-base font-black text-carbon leading-tight">{stats.total}</span>
          </div>
        </div>
        <div className="bg-white px-3 py-2.5 rounded-tile border border-linea/80 flex items-center gap-2.5">
          <Clock className="w-4 h-4 text-sky-700 shrink-0" />
          <div>
            <span className="text-[10px] font-bold text-olivo uppercase block leading-tight">En curso</span>
            <span className="text-base font-black text-carbon leading-tight">{stats.enCurso}</span>
          </div>
        </div>
        <div className="bg-white px-3 py-2.5 rounded-tile border border-linea/80 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
          <div>
            <span className="text-[10px] font-bold text-olivo uppercase block leading-tight">Alerta</span>
            <span className="text-base font-black text-carbon leading-tight">{stats.alertas}</span>
          </div>
        </div>
        <div className="bg-white px-3 py-2.5 rounded-tile border border-linea/80 flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <div>
            <span className="text-[10px] font-bold text-olivo uppercase block leading-tight">Cumplen</span>
            <span className="text-base font-black text-carbon leading-tight">{stats.cumplen}</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div data-tour="filtros">
      <BeneficiarioFilter
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        seguimientoFilter={seguimientoFilter}
        onSeguimientoFilterChange={(valor) => {
          setSeguimientoFilter(valor);
          setPage(1);
        }}
        estadoFilter={estadoFilter}
        onEstadoFilterChange={(valor) => {
          setEstadoFilter(valor);
          setPage(1);
        }}
        onRefresh={refetch}
        isLoading={isLoading || isFetching}
        totalCount={paginacion?.total ?? beneficiariesList.length}
      />
      </div>

      <div data-tour="tabla-padron">
        <BeneficiariosTable
          beneficiarios={beneficiariesList}
          isLoading={isLoading}
          onViewDetails={(b) => {
            setSelectedId(b.id);
            seleccionarPersona(b);
          }}
        />
      </div>
      {paginacion && paginacion.total > 0 && (
        <div className="bg-white rounded-tile border border-linea/80 shadow-xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-olivo">
            <div>
              Mostrando{" "}
              <strong className="text-carbon">{paginacion.from ?? 0}</strong>
              –
              <strong className="text-carbon">{paginacion.to ?? 0}</strong>
              {" de "}
              <strong className="text-carbon">{paginacion.total}</strong>
              {" · página "}
              <strong className="text-carbon">{paginacion.current_page}</strong>
              {" de "}
              <strong className="text-carbon">{paginacion.last_page}</strong>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((actual) => Math.max(1, actual - 1))}
                disabled={paginacion.current_page <= 1 || isFetching}
                className="h-8 px-2 text-xs"
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((actual) => actual + 1)}
                disabled={!paginacion.has_more_pages || isFetching}
                className="h-8 px-2 text-xs"
              >
                Siguiente
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
        </div>
      )}
      </>
      )}

      {/* Detalle Integral Modal */}
      <BeneficiarioDetalleModal
        isOpen={seccion === "padron" && Boolean(selectedBeneficiario)}
        onClose={() => setSelectedId(null)}
        beneficiario={selectedBeneficiario}
        onGenerarReporte={(hitoId) => setSelectedHitoIdForReporte(hitoId)}
      />

      {/* Modal Reporte Oficial de Cumplimiento de Hito */}
      <ReporteHitoModal
        isOpen={Boolean(selectedHitoIdForReporte)}
        onClose={() => setSelectedHitoIdForReporte(null)}
        hitoId={selectedHitoIdForReporte}
      />

      <PersonaUsuarioModal
        isOpen={registrarAbierto}
        soloBeneficiario
        onClose={() => setRegistrarAbierto(false)}
        onSuccess={(mensaje) => {
          notify.success(mensaje);
        }}
      />
    </div>
  );
}

export default BeneficiariosPage;
