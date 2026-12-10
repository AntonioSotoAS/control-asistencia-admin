import { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { useAppDispatch } from "@/app/hooks";
import { store } from "@/app/store";
import { parcharConsultas } from "@/shared/services/cacheListas";
import { JustificacionesTable } from "../components/JustificacionesTable";
import { JustificacionModal } from "../components/JustificacionModal";
import { DetalleJustificacionModal } from "../components/DetalleJustificacionModal";
import { Button } from "@/components/ui";
import { Plus, Search, RefreshCw } from "lucide-react";
import { useDebounce } from "@/shared/hooks/useDebounce";
import {
  useGetJustificacionesPaginadasQuery,
  useRegistrarJustificacionMutation,
} from "../services/justificacionesApi";
import { baseApi, API_BASE_URL } from "@/shared/services/baseApi";
import type {
  Justificacion,
  RegistrarJustificacionPayload,
} from "../types/justificacion.types";
import { notify, mensajeDeError } from "@/shared/notify";

const POR_PAGINA = 15;

export function JustificacionesPage({
  embebida = false,
  busquedaInicial,
}: {
  embebida?: boolean;
  /** Texto con el que se abre el buscador (p. ej. el DNI del beneficiario seleccionado). */
  busquedaInicial?: string;
}) {
  const [filterStatus, setFilterStatus] = useState<
    "TODOS" | "ENVIADA" | "PENDIENTE" | "EN_REVISION" | "APROBADA" | "OBSERVADA" | "RECHAZADA"
  >("TODOS");
  const [searchTerm, setSearchTerm] = useState(busquedaInicial ?? "");
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const dispatch = useAppDispatch();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filterStatus]);

  const {
    data: listado,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetJustificacionesPaginadasQuery({
    q: debouncedSearch,
    estado: filterStatus,
    page,
    limit: POR_PAGINA,
  });
  const justificaciones = listado?.items ?? [];
  const paginacion = listado?.pagination;

  const [registrarJustificacion, { isLoading: isRegistering }] =
    useRegistrarJustificacionMutation();

  const selectedJustificacion = useMemo(
    () => justificaciones.find((item) => item.id === selectedId) ?? null,
    [justificaciones, selectedId],
  );

  const showNotification = (msg: string) => {
    notify.success(msg);
  };

  const pendingCount = listado?.resumen.pendientes ?? 0;

  const handleSaveJustificacion = async (payload: RegistrarJustificacionPayload) => {
    await registrarJustificacion(payload).unwrap();
    showNotification("Justificación de inasistencia registrada correctamente.");
  };

  const handleStatusChange = async (id: number, newStatus: string) => {
    // Mapeo al estándar del backend
    const backendStatus =
      newStatus === "revision"
        ? "en_revision"
        : newStatus === "aprobada"
        ? "aceptada"
        : newStatus;

    const token = sessionStorage.getItem("token");
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    try {
      // 1. Endpoint REST del backend: PUT /api/justificaciones/{id}/estado
      // 2. Si no responde, fallback a PATCH /api/justificaciones/{id}
      try {
        await axios.put(
          `${API_BASE_URL}/justificaciones/${id}/estado`,
          { estado: backendStatus },
          { headers }
        );
      } catch {
        await axios.patch(
          `${API_BASE_URL}/justificaciones/${id}`,
          { estado: newStatus },
          { headers }
        );
      }

      parcharConsultas(dispatch, store.getState, "getJustificaciones", (lista) => {
        const item = lista.find((row) => row.id === id) as Justificacion | undefined;
        if (item) item.estado = newStatus.toUpperCase();
      });
      dispatch(baseApi.util.invalidateTags([{ type: "Justificacion", id: "LIST" }]));
      showNotification(`Estado de la justificación #${id} actualizado a "${newStatus}".`);
    } catch (err: unknown) {
      console.error(err);
      notify.error(mensajeDeError(err, "No se pudo actualizar el estado de la justificación."));
    }
  };

  return (
    <div className="space-y-6">

      {/* Cabecera y Controles */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 bg-white p-5 rounded-tile border border-linea/80 shadow-xs">
        {!embebida && (
        <div>
          <h2 className="text-lg font-black text-carbon tracking-tight">
            Bandeja de Justificaciones
          </h2>
          <p className="text-xs text-olivo mt-0.5">
            Registro y control de inasistencias fundamentadas con sustento probatorio.
          </p>
        </div>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Barra de búsqueda */}
          <div className="relative w-full sm:w-auto sm:min-w-[260px]">
            <Search className="w-4 h-4 text-olivo/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar por DNI, beneficiario o motivo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs font-semibold bg-suave/70 border border-linea rounded-field pl-10 pr-4 py-2.5 text-carbon placeholder:text-carbon/40 focus:outline-none focus:border-guinda focus:bg-white transition"
            />
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              isLoading={isFetching && !isLoading}
              className="px-3"
              title="Refrescar lista desde el servidor"
            >
              <RefreshCw className="w-4 h-4 text-olivo" />
            </Button>

            <Button
              variant="primary"
              onClick={() => setIsCreateOpen(true)}
              data-tour="justificaciones-registrar"
              leftIcon={<Plus className="w-4 h-4" />}
              className="font-bold shrink-0"
            >
              Registrar Justificación
            </Button>
          </div>
        </div>
      </div>

      {/* Pestañas de Filtrado por Estado */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1" data-tour="justificaciones-estados">
        {(
          [
            { id: "TODOS", label: "Todas" },
            { id: "ENVIADA", label: `Enviadas (${pendingCount})` },
            { id: "EN_REVISION", label: "En Revisión" },
            { id: "APROBADA", label: "Aprobadas" },
            { id: "OBSERVADA", label: "Observadas" },
            { id: "RECHAZADA", label: "Rechazadas" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setFilterStatus(tab.id);
              setPage(1);
            }}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${filterStatus === tab.id
              ? "bg-guinda text-white shadow-xs"
              : "bg-white text-olivo hover:text-carbon border border-linea/80"
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tabla con datos de la API */}
      <div data-tour="justificaciones-tabla">
      <JustificacionesTable
        justificaciones={justificaciones}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        error={error}
        paginacion={paginacion}
        onPageChange={setPage}
        onViewDetail={(item) => setSelectedId(item.id)}
        onStatusChange={handleStatusChange}
        onRetry={() => refetch()}
      />
      </div>

      {/* Modal Registrar Justificación */}
      <JustificacionModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSave={handleSaveJustificacion}
        isLoading={isRegistering}
      />

      {/* Modal Detalle de Justificación */}
      <DetalleJustificacionModal
        isOpen={Boolean(selectedJustificacion)}
        onClose={() => setSelectedId(null)}
        justificacion={selectedJustificacion}
        onStatusChange={handleStatusChange}
      />
    </div>
  );
}

export default JustificacionesPage;
