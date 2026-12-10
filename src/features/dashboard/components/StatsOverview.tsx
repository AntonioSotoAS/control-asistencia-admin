import { Users, CheckCircle2, Hourglass, ShieldAlert, FileClock } from "lucide-react";
import type { VistaCumplimiento } from "./CumplimientoPanel";

export interface ResumenDashboard {
  conSesiones: number;
  cumplidos: number;
  cumplidosPorValidar: number;
  cerca: number;
  riesgo: number;
  sinHito: number;
  justificacionesPendientes: number;
}

interface StatsOverviewProps {
  resumen: ResumenDashboard;
  vistaActiva?: VistaCumplimiento;
  onSelect?: (vista: VistaCumplimiento) => void;
  onVerJustificaciones?: () => void;
}

export function StatsOverview({ resumen, vistaActiva, onSelect, onVerJustificaciones }: StatsOverviewProps) {
  const cards = [
    {
      key: "EN_CURSO" as const,
      title: "Beneficiarios con sesiones",
      value: resumen.conSesiones,
      detalle: resumen.sinHito > 0 ? `${resumen.sinHito} sin sesiones asignadas` : "Todos tienen sesiones asignadas",
      icon: Users,
      color: "bg-carbon text-white",
      ring: "ring-carbon/30",
    },
    {
      key: "CUMPLIDO" as const,
      title: "Cumplieron",
      value: resumen.cumplidos,
      detalle:
        resumen.cumplidosPorValidar > 0
          ? `${resumen.cumplidosPorValidar} pendiente(s) de validar`
          : "Todos validados",
      icon: CheckCircle2,
      color: "bg-emerald-700 text-white",
      ring: "ring-emerald-600/40",
    },
    {
      key: "CERCA" as const,
      title: "Cerca de cumplir",
      value: resumen.cerca,
      detalle: "Les faltan 1 o 2 sesiones",
      icon: Hourglass,
      color: "bg-sky-700 text-white",
      ring: "ring-sky-600/40",
    },
    {
      key: "RIESGO" as const,
      title: "En riesgo",
      value: resumen.riesgo,
      detalle: "Faltas sin justificar o sin fechas",
      icon: ShieldAlert,
      color: "bg-rose-700 text-white",
      ring: "ring-rose-600/40",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4" data-tour="dashboard-indicadores">
      {cards.map((card) => {
        const Icon = card.icon;
        const activa = vistaActiva === card.key;
        return (
          <button
            key={card.key}
            type="button"
            onClick={() => onSelect?.(card.key)}
            className={`text-left bg-white rounded-card border border-linea/80 p-5 shadow-sm transition-all hover:shadow-md cursor-pointer ${
              activa ? `ring-2 ${card.ring}` : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-olivo/90">{card.title}</span>
              <div className={`w-9 h-9 rounded-tile flex items-center justify-center shrink-0 ${card.color}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-3xl font-black text-carbon tracking-tight tabular-nums">{card.value}</div>
            <div className="mt-1 text-xs font-semibold text-olivo">{card.detalle}</div>
          </button>
        );
      })}

      <button
        type="button"
        onClick={onVerJustificaciones}
        className="text-left bg-white rounded-card border border-linea/80 p-5 shadow-sm transition-all hover:shadow-md cursor-pointer"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-olivo/90">Justificaciones por revisar</span>
          <div className="w-9 h-9 rounded-tile flex items-center justify-center shrink-0 bg-guinda text-white">
            <FileClock className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3 text-3xl font-black text-carbon tracking-tight tabular-nums">
          {resumen.justificacionesPendientes}
        </div>
        <div className="mt-1 text-xs font-semibold text-olivo">Ir a justificaciones</div>
      </button>
    </div>
  );
}
