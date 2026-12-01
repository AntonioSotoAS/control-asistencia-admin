import { useState } from "react";
import { ActosProcesalesTable } from "../components/ActosProcesalesTable";
import { PersonaUsuarioModal } from "@/features/personas/components/PersonaUsuarioModal";
import { Button } from "@/components/ui";
import {
  Scale,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  X,
} from "lucide-react";
import { useDebounce } from "@/shared/hooks/useDebounce";
import { useGetActosProcesalesQuery } from "../services/actosProcesalesApi";
import type { ActoProcesal } from "../types/actoProcesal.types";
import { notify } from "@/shared/notify";

export function ActosProcesalesPage() {
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [docId, setDocId] = useState("");
  const [expediente, setExpediente] = useState("");
  const [soloSinDni, setSoloSinDni] = useState(false);
  const [tipoParte, setTipoParte] = useState<"" | "VIC" | "AGE">("");
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  const debouncedDocId = useDebounce(docId, 400);
  const debouncedExpediente = useDebounce(expediente, 400);

  // Estado para el modal unificado de Registrar Persona y Cuenta
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedActo, setSelectedActo] = useState<ActoProcesal | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | undefined>(undefined);

  // Fallback si la fecha desde y fecha hasta coinciden, o solo se indica una fecha
  const fallbackSingleDate =
    fechaDesde && fechaHasta && fechaDesde === fechaHasta
      ? fechaDesde
      : fechaDesde && !fechaHasta
        ? fechaDesde
        : undefined;

  const { data, isLoading, isFetching, isError, error, refetch } = useGetActosProcesalesQuery({
    page,
    limit,
    x_doc_id: debouncedDocId.trim() || undefined,
    expediente: debouncedExpediente.trim() || undefined,
    sin_dni: soloSinDni || undefined,
    l_tipo_parte: tipoParte || undefined,
    fecha_inicio: fechaDesde || undefined,
    fecha_fin: fechaHasta || undefined,
    desde: fechaDesde || undefined,
    hasta: fechaHasta || undefined,
    f_ingreso_acto: fallbackSingleDate,
  });

  const actos = data?.data || [];
  const pagination = data?.pagination;

  const showNotification = (msg: string) => {
    notify.success(msg);
  };

  const handleOpenRegistrar = (targetActo?: ActoProcesal) => {
    setSelectedActo(targetActo || null);
    setSelectedDocId(targetActo?.x_doc_id || undefined);
    setIsModalOpen(true);
  };

  const handleResetFilters = () => {
    setDocId("");
    setExpediente("");
    setSoloSinDni(false);
    setTipoParte("");
    setFechaDesde("");
    setFechaHasta("");
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    docId || expediente || soloSinDni || tipoParte || fechaDesde || fechaHasta
  );

  return (
    <div className="space-y-6">

      {/* Cabecera y Barra de Filtros */}
      <div className="bg-white p-5 rounded-tile border border-linea/80 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#562599] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                <Scale className="w-4 h-4" />
              </div>
              <h2 className="text-xl font-black text-carbon tracking-tight">
                Consulta de Expedientes
              </h2>
            </div>
            <p className="text-xs text-olivo">
              Exploración de expedientes judiciales, partes y resoluciones emitidos por los juzgados de la Corte.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              isLoading={isFetching}
              title="Refrescar lista desde el servidor"
            >
              <RefreshCw className="w-4 h-4 text-olivo" />
            </Button>

            <Button
              variant="primary"
              onClick={() => handleOpenRegistrar()}
              leftIcon={<UserPlus className="w-4 h-4 text-white" />}
              className="bg-[#562599] hover:bg-[#471e7f] text-white font-bold shrink-0"
            >
              Registrar Persona y Cuenta
            </Button>
          </div>
        </div>

        {/* Filtros de consulta */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-2 border-t border-linea/60 text-xs items-end">
          {/* Documento DNI */}
          <div className="lg:col-span-2">
            <label className="text-[11px] font-bold text-olivo uppercase block mb-1">
              Documento (DNI)
            </label>
            <div className="relative">
              <input
                type="text"
                value={docId}
                disabled={soloSinDni}
                onChange={(e) => {
                  setDocId(e.target.value);
                  setPage(1);
                }}
                placeholder={soloSinDni ? "Filtro sin DNI activo" : "Buscar por DNI..."}
                className="w-full text-xs font-semibold bg-suave/60 border border-linea rounded-field px-3 py-2 text-carbon focus:outline-none focus:border-guinda focus:bg-white transition font-mono disabled:opacity-50 disabled:cursor-not-allowed"
              />
              {docId && (
                <button
                  type="button"
                  onClick={() => {
                    setDocId("");
                    setPage(1);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-olivo/60 hover:text-carbon"
                  title="Borrar DNI"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold text-olivo hover:text-carbon select-none mt-1.5 transition">
              <input
                type="checkbox"
                checked={soloSinDni}
                onChange={(e) => {
                  setSoloSinDni(e.target.checked);
                  if (e.target.checked) setDocId("");
                  setPage(1);
                }}
                className="rounded border-linea text-[#562599] focus:ring-[#562599] h-3.5 w-3.5 cursor-pointer"
              />
              <span>Ver solo sin DNI</span>
            </label>
          </div>

          {/* Expediente */}
          <div className="lg:col-span-2">
            <label className="text-[11px] font-bold text-olivo uppercase block mb-1">
              Expediente
            </label>
            <div className="relative">
              <input
                type="text"
                value={expediente}
                onChange={(e) => {
                  setExpediente(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar por expediente..."
                className="w-full text-xs font-semibold bg-suave/60 border border-linea rounded-field px-3 py-2 text-carbon focus:outline-none focus:border-guinda focus:bg-white transition font-mono"
              />
              {expediente && (
                <button
                  type="button"
                  onClick={() => {
                    setExpediente("");
                    setPage(1);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-olivo/60 hover:text-carbon"
                  title="Borrar expediente"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <span className="text-[10px] text-olivo/80 block mt-1.5">
              Ej: 06256-2026, 05544...
            </span>
          </div>

          {/* Tipo de parte */}
          <div className="lg:col-span-2">
            <label className="text-[11px] font-bold text-olivo uppercase block mb-1">
              Tipo de parte
            </label>
            <select
              value={tipoParte}
              onChange={(e) => {
                setTipoParte(e.target.value as "" | "VIC" | "AGE");
                setPage(1);
              }}
              className="w-full text-xs font-semibold bg-suave/60 border border-linea rounded-field px-3 py-2 text-carbon focus:outline-none focus:border-guinda focus:bg-white transition cursor-pointer"
            >
              <option value="">Todos</option>
              <option value="VIC">VIC</option>
              <option value="AGE">AGE</option>
            </select>
            <span className="text-[10px] text-olivo/80 block mt-1.5">
              Víctima o agresor
            </span>
          </div>

          {/* Fecha Desde */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-bold text-olivo uppercase block">
                Fecha Desde
              </label>
              {fechaDesde && (
                <button
                  type="button"
                  onClick={() => {
                    setFechaDesde("");
                    setPage(1);
                  }}
                  className="text-[10px] text-olivo hover:text-rose-600 font-semibold"
                  title="Quitar fecha desde"
                >
                  Limpiar
                </button>
              )}
            </div>
            <input
              type="date"
              value={fechaDesde}
              max={fechaHasta || undefined}
              onChange={(e) => {
                setFechaDesde(e.target.value);
                setPage(1);
              }}
              className="w-full text-xs font-semibold bg-suave/60 border border-linea rounded-field px-3 py-2 text-carbon focus:outline-none focus:border-guinda focus:bg-white transition"
            />
            <span className="text-[10px] text-olivo/80 block mt-1.5">
              Desde (ingreso)
            </span>
          </div>

          {/* Fecha Hasta */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-bold text-olivo uppercase block">
                Fecha Hasta
              </label>
              {fechaHasta && (
                <button
                  type="button"
                  onClick={() => {
                    setFechaHasta("");
                    setPage(1);
                  }}
                  className="text-[10px] text-olivo hover:text-rose-600 font-semibold"
                  title="Quitar fecha hasta"
                >
                  Limpiar
                </button>
              )}
            </div>
            <input
              type="date"
              value={fechaHasta}
              min={fechaDesde || undefined}
              onChange={(e) => {
                setFechaHasta(e.target.value);
                setPage(1);
              }}
              className="w-full text-xs font-semibold bg-suave/60 border border-linea rounded-field px-3 py-2 text-carbon focus:outline-none focus:border-guinda focus:bg-white transition"
            />
            <span className="text-[10px] text-olivo/80 block mt-1.5">
              Hasta (ingreso)
            </span>
          </div>

          {/* Limpiar Filtros */}
          <div className="lg:col-span-2 flex flex-col justify-end">
            {hasActiveFilters ? (
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
                className="w-full text-xs h-9 flex items-center justify-center gap-1.5 mb-5"
              >
                <X className="w-3.5 h-3.5 text-olivo" />
                <span>Limpiar Filtros</span>
              </Button>
            ) : (
              <div className="h-9 mb-5" />
            )}
          </div>
        </div>
      </div>

      {/* Tabla Principal */}
      <div className="bg-white rounded-tile border border-linea/80 shadow-xs overflow-hidden">
        <ActosProcesalesTable
          actos={actos}
          isLoading={isLoading}
          isError={isError}
          error={error}
          onRegistrarPersona={(acto) => handleOpenRegistrar(acto)}
          onRetry={() => refetch()}
        />

        {/* Paginación */}
        {pagination && pagination.total > 0 && (
          <div className="p-4 border-t border-linea/80 bg-suave/30 flex items-center justify-between text-xs text-olivo">
            <div>
              Mostrando página <strong className="text-carbon">{pagination.current_page}</strong> de{" "}
              <strong className="text-carbon">{pagination.last_page}</strong> (
              {pagination.total} expedientes registrados)
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.current_page <= 1 || isFetching}
                className="h-8 px-2 text-xs"
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p + 1)}
                disabled={!pagination.has_more_pages || isFetching}
                className="h-8 px-2 text-xs"
              >
                Siguiente
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Unificado Registrar Persona y Cuenta */}
      <PersonaUsuarioModal
        isOpen={isModalOpen}
        initialDni={selectedDocId}
        initialActo={selectedActo}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedDocId(undefined);
          setSelectedActo(null);
        }}
        onSuccess={showNotification}
      />
    </div>
  );
}

export default ActosProcesalesPage;
