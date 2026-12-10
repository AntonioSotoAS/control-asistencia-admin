import { useMemo } from "react";
import { Link } from "react-router";
import { CalendarDays, CheckCircle2, Clock } from "lucide-react";
import { rutaBeneficiario } from "@/features/beneficiarios/utils/rutas";
import type { SesionAgenda } from "../types/dashboard.types";
import { formatearFecha } from "../utils/formato";
import { sesionAsistida } from "../utils/cumplimiento";

interface AgendaSemanaProps {
  agenda: SesionAgenda[];
  hoy: string;
  isLoading?: boolean;
  className?: string;
}

export function AgendaSemana({ agenda, hoy, isLoading, className = "" }: AgendaSemanaProps) {
  const porDia = useMemo(() => {
    const grupos = new Map<string, SesionAgenda[]>();
    agenda.forEach((a) => {
      const lista = grupos.get(a.sesion.dia) ?? [];
      lista.push(a);
      grupos.set(a.sesion.dia, lista);
    });
    return [...grupos.entries()];
  }, [agenda]);

  const deHoy = agenda.filter((a) => a.sesion.dia === hoy);
  const marcaronHoy = deHoy.filter((a) => sesionAsistida(a.sesion)).length;

  return (
    <div
      className={`bg-white rounded-tile border border-linea/80 shadow-xs overflow-hidden flex flex-col ${className}`}
      data-tour="dashboard-agenda"
    >
      <div className="p-5 border-b border-linea/70 bg-[#fdfdfc]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-guinda/10 text-guinda flex items-center justify-center">
            <CalendarDays className="w-4 h-4" />
          </div>
          <h3 className="text-base font-black text-carbon tracking-tight">Agenda de los próximos 7 días</h3>
        </div>
        <p className="text-xs text-olivo mt-1 pl-10">
          Hoy: {deHoy.length} sesión(es) · {marcaronHoy} ya marcaron
        </p>
      </div>

      {isLoading ? (
        <div className="p-10 text-center text-olivo text-xs font-semibold">Cargando agenda...</div>
      ) : porDia.length === 0 ? (
        <div className="p-10 text-center text-xs text-olivo">No hay sesiones programadas esta semana.</div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto max-h-[420px] lg:max-h-none divide-y divide-linea/60">
          {porDia.map(([dia, items]) => (
            <div key={dia} className="px-5 py-3">
              <div className="text-[11px] font-black uppercase tracking-wider text-olivo mb-2">
                {dia === hoy ? "Hoy · " : ""}
                {formatearFecha(dia)} · {items.length}
              </div>
              <ul className="space-y-1.5">
                {items.map(({ key, sesion, beneficiario }) => {
                  const asistio = sesionAsistida(sesion);
                  const ultima = beneficiario.restantes === 1 && !asistio;
                  return (
                    <li key={key} className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <Link
                          to={rutaBeneficiario({ id: beneficiario.personaId, dni: beneficiario.persona.dni }, "asistencias")}
                          className="font-bold text-carbon hover:text-guinda hover:underline block truncate"
                          title="Ver asistencias del beneficiario"
                        >
                          {beneficiario.persona.nombre}
                        </Link>
                        <span className="text-[11px] text-olivo">
                          {sesion.hora ? `${sesion.hora.slice(0, 5)} · ` : ""}
                          {beneficiario.asistidas}/{beneficiario.requeridas} sesiones
                          {ultima && <span className="font-bold text-sky-700"> · última sesión</span>}
                        </span>
                      </div>
                      {asistio ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Asistió
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-olivo shrink-0">
                          <Clock className="w-3.5 h-3.5" /> Pendiente
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
