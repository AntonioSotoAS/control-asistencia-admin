import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { StatsOverview, type ResumenDashboard } from "../components/StatsOverview";
import { CumplimientoPanel, type VistaCumplimiento } from "../components/CumplimientoPanel";
import { AgendaSemana } from "../components/AgendaSemana";
import { AvanceProgramaCard } from "../components/AvanceProgramaCard";
import { MonitorInasistencias } from "../components/MonitorInasistencias";
import { FichaContactoModal } from "../components/FichaContactoModal";
import { SatisfaccionCard } from "../components/SatisfaccionCard";
import { JustificacionModal } from "@/features/justificaciones/components/JustificacionModal";
import { Button } from "@/components/ui";
import { RefreshCw, LayoutDashboard, ShieldAlert, GraduationCap } from "lucide-react";
import {
  iniciarTutorialDashboard,
  marcarTutorialDashboardVisto,
  tutorialDashboardVisto,
} from "../tutorial/tutorialDashboard";
import { useGetHitosDashboardQuery } from "@/features/hitos/services/hitosApi";
import { OPCIONES_CONSULTA_DASHBOARD } from "../utils/cacheDashboard";
import { useGetPersonasQuery } from "@/features/personas/services/personasApi";
import {
  useGetJustificacionesQuery,
  useRegistrarJustificacionMutation,
} from "@/features/justificaciones/services/justificacionesApi";
import type { AlertaInasistencia } from "../types/dashboard.types";
import type { RegistrarJustificacionPayload } from "@/features/justificaciones/types/justificacion.types";
import { calcularCumplimiento, hoyISO, justificacionEstaPendiente } from "../utils/cumplimiento";
import { notify } from "@/shared/notify";

export function DashboardPage() {
  const navigate = useNavigate();
  const [vista, setVista] = useState<VistaCumplimiento>("CERCA");
  const [alertaFicha, setAlertaFicha] = useState<AlertaInasistencia | null>(null);
  const [alertaJustificacion, setAlertaJustificacion] = useState<AlertaInasistencia | null>(null);

  // Datos en caché: se piden al API solo si cambian, si son viejos o al pulsar "Actualizar datos".
  const hitosQuery = useGetHitosDashboardQuery(undefined, OPCIONES_CONSULTA_DASHBOARD);
  const personasQuery = useGetPersonasQuery(undefined, OPCIONES_CONSULTA_DASHBOARD);
  const justificacionesQuery = useGetJustificacionesQuery(undefined, OPCIONES_CONSULTA_DASHBOARD);
  const [registrarJustificacion, { isLoading: isRegisteringJust }] = useRegistrarJustificacionMutation();

  const hitos = useMemo(() => hitosQuery.data ?? [], [hitosQuery.data]);
  const personas = useMemo(() => personasQuery.data ?? [], [personasQuery.data]);
  const justificaciones = useMemo(() => justificacionesQuery.data ?? [], [justificacionesQuery.data]);

  const hoy = hoyISO();

  const { beneficiarios, alertas, agenda } = useMemo(
    () => calcularCumplimiento(hitos, justificaciones, personas, hoy),
    [hitos, justificaciones, personas, hoy],
  );

  const resumen = useMemo<ResumenDashboard>(() => {
    const cumplidos = beneficiarios.filter((b) => b.categoria === "CUMPLIDO");
    return {
      conSesiones: beneficiarios.filter((b) => b.categoria !== "SIN_HITO").length,
      cumplidos: cumplidos.length,
      cumplidosPorValidar: cumplidos.filter((b) => b.revision !== "valida" && b.revision !== "observada").length,
      cerca: beneficiarios.filter((b) => b.categoria === "CERCA").length,
      riesgo: beneficiarios.filter((b) => b.enRiesgo).length,
      sinHito: beneficiarios.filter((b) => b.categoria === "SIN_HITO").length,
      justificacionesPendientes: justificaciones.filter(justificacionEstaPendiente).length,
    };
  }, [beneficiarios, justificaciones]);

  const faltasSinJustificar = alertas.filter(
    (a) => a.tipo === "FALTA" && a.estadoJustificacion === "SIN_JUSTIFICAR",
  ).length;

  const isLoading = hitosQuery.isLoading || personasQuery.isLoading;
  const isFetching = hitosQuery.isFetching || personasQuery.isFetching || justificacionesQuery.isFetching;

  const handleRefreshAll = async () => {
    await Promise.all([hitosQuery.refetch(), personasQuery.refetch(), justificacionesQuery.refetch()]);
    notify.success("Datos del panel actualizados.");
  };

  const handleSelectVista = (v: VistaCumplimiento) => {
    setVista(v);
    document.getElementById("panel-cumplimiento")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // ---- Tutorial (driver.js) ----
  const tourRef = useRef<ReturnType<typeof iniciarTutorialDashboard> | null>(null);
  const iniciarTutorial = () => {
    tourRef.current?.destroy();
    tourRef.current = iniciarTutorialDashboard(() => {
      marcarTutorialDashboardVisto();
      tourRef.current = null;
    });
  };

  // Primera visita: el tutorial se abre solo una vez, cuando ya hay datos en pantalla.
  const autoIniciado = useRef(false);
  useEffect(() => {
    if (autoIniciado.current || isLoading || tutorialDashboardVisto()) return;
    const timer = window.setTimeout(() => {
      autoIniciado.current = true;
      iniciarTutorial();
    }, 600);
    return () => window.clearTimeout(timer);
  }, [isLoading]);

  // Cerrar el tour si se sale de la pantalla.
  useEffect(() => () => tourRef.current?.destroy(), []);

  const handleSaveJustificacion = async (payload: RegistrarJustificacionPayload) => {
    await registrarJustificacion(payload).unwrap();
    notify.success(`Justificación registrada para ${alertaJustificacion?.nombre}.`);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-tile border border-linea/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-guinda text-white flex items-center justify-center shadow-xs">
              <LayoutDashboard className="w-4 h-4" />
            </div>
            <h2 className="text-xl font-black text-carbon tracking-tight">Panel de cumplimiento de sesiones</h2>
          </div>
          <p className="text-xs text-olivo">
            Quiénes ya cumplieron, quiénes están cerca y a quiénes hay que contactar.
          </p>
        </div>
        <div className="flex items-center gap-2 self-end md:self-center">
          <Button
            variant="outline"
            size="sm"
            onClick={iniciarTutorial}
            leftIcon={<GraduationCap className="w-4 h-4 text-olivo" />}
            data-tour="dashboard-tutorial"
          >
            Ver tutorial
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefreshAll}
            isLoading={isFetching}
            leftIcon={<RefreshCw className="w-4 h-4 text-olivo" />}
            data-tour="dashboard-actualizar"
          >
            Actualizar datos
          </Button>
        </div>
      </div>

      {hitosQuery.isError && (
        <div className="p-4 rounded-tile bg-rose-50 border border-rose-200 text-sm text-rose-900 font-semibold">
          No se pudo cargar el avance de hitos. Intenta actualizar los datos.
        </div>
      )}

      {faltasSinJustificar > 0 && (
        <div className="p-4 rounded-tile bg-rose-50 border border-rose-200 text-rose-900 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-extrabold text-rose-950">
              {faltasSinJustificar} falta(s) sin justificar
            </h4>
            <p className="text-xs text-rose-800 mt-0.5">
              Revisa el monitor de faltas al final del panel para contactar a los beneficiarios.
            </p>
          </div>
        </div>
      )}

      <StatsOverview
        resumen={resumen}
        vistaActiva={vista}
        onSelect={handleSelectVista}
        onVerJustificaciones={() => navigate("/beneficiarios?seccion=justificaciones")}
      />

      <AvanceProgramaCard beneficiarios={beneficiarios} isLoading={isLoading} />

      {/* La columna derecha toma la altura del panel de cumplimiento: la agenda
          usa el espacio libre con scroll y satisfacción queda alineada abajo. */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 scroll-mt-4 lg:min-h-[760px]" id="panel-cumplimiento" data-tour="dashboard-cumplimiento">
          <CumplimientoPanel
            className="h-full"
            beneficiarios={beneficiarios}
            vista={vista}
            onVistaChange={setVista}
            isLoading={isLoading}
          />
        </div>
        <div className="lg:col-span-1 lg:relative">
          <div className="flex flex-col gap-6 lg:absolute lg:inset-0">
            <AgendaSemana agenda={agenda} hoy={hoy} isLoading={isLoading} className="lg:flex-1 lg:min-h-0" />
            <SatisfaccionCard className="shrink-0" />
          </div>
        </div>
      </div>

      <MonitorInasistencias
        alertas={alertas}
        isLoading={isLoading}
        onOpenFicha={setAlertaFicha}
        onRegistrarJustificacion={setAlertaJustificacion}
      />

      <FichaContactoModal
        isOpen={Boolean(alertaFicha)}
        onClose={() => setAlertaFicha(null)}
        alerta={alertaFicha}
        onRegistrarJustificacion={setAlertaJustificacion}
      />

      <JustificacionModal
        key={alertaJustificacion?.id ?? "nueva"}
        inicial={
          alertaJustificacion
            ? {
                personaId: alertaJustificacion.personaId,
                nombre: alertaJustificacion.nombre,
                dni: alertaJustificacion.dni,
                fecha: alertaJustificacion.fecha,
                sesionId: alertaJustificacion.sesionId,
              }
            : undefined
        }
        isOpen={Boolean(alertaJustificacion)}
        onClose={() => setAlertaJustificacion(null)}
        onSave={handleSaveJustificacion}
        isLoading={isRegisteringJust}
      />
    </div>
  );
}

export default DashboardPage;
