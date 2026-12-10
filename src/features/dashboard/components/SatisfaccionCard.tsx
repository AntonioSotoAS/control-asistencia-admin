import { useState } from "react";
import { Button } from "@/components/ui";
import { Star, RefreshCw, Sparkles, ChevronRight, Loader2 } from "lucide-react";
import { useGetReporteSatisfaccionQuery } from "../services/satisfaccionApi";
import { DetalleSatisfaccionModal } from "./DetalleSatisfaccionModal";
import { OPCIONES_CONSULTA_DASHBOARD } from "../utils/cacheDashboard";

const NIVELES_BASE = [
  { nivel: 5, etiqueta: "Muy satisfecho", total: 0 },
  { nivel: 4, etiqueta: "Satisfecho", total: 0 },
  { nivel: 3, etiqueta: "Neutral", total: 0 },
  { nivel: 2, etiqueta: "Insatisfecho", total: 0 },
  { nivel: 1, etiqueta: "Muy insatisfecho", total: 0 },
];

/** Escala divergente: verde (satisfecho) → gris neutro → rojo (insatisfecho). */
const COLOR_NIVEL: Record<number, string> = {
  5: "bg-emerald-600",
  4: "bg-emerald-400",
  3: "bg-stone-400",
  2: "bg-orange-400",
  1: "bg-rose-600",
};

function Estrellas({ valor }: { valor: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${valor.toFixed(1)} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`w-4 h-4 ${n <= Math.round(valor) ? "fill-amber-400 text-amber-400" : "text-linea fill-suave"}`}
        />
      ))}
    </div>
  );
}

export function SatisfaccionCard({ className = "" }: { className?: string }) {
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const { data, isLoading, isFetching, refetch } = useGetReporteSatisfaccionQuery(undefined, OPCIONES_CONSULTA_DASHBOARD);

  const general = data?.general;
  const total = general?.total ?? 0;
  const promedio = general?.promedio ?? null;
  const actualizados = general?.actualizados ?? 0;

  const niveles = NIVELES_BASE.map((base) => {
    const real = general?.por_nivel?.find((n) => n.nivel === base.nivel);
    return { ...base, etiqueta: real?.etiqueta || base.etiqueta, total: real?.total ?? 0 };
  });
  const satisfechos = niveles.filter((n) => n.nivel >= 4).reduce((s, n) => s + n.total, 0);
  const pctSatisfechos = total > 0 ? Math.round((satisfechos / total) * 100) : 0;

  return (
    <>
      <div
        className={`bg-white rounded-tile border border-linea/80 shadow-xs overflow-hidden flex flex-col ${className}`}
        data-tour="dashboard-satisfaccion"
      >
        <div className="p-5 border-b border-linea/70 bg-[#fdfdfc] flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Star className="w-4 h-4 fill-amber-400" />
            </div>
            <div>
              <h3 className="text-base font-black text-carbon tracking-tight">Nivel de satisfacción</h3>
              <p className="text-xs text-olivo">Calificación de los beneficiarios en la app</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => refetch()}
            isLoading={isFetching}
            className="h-8 w-8 p-0 text-olivo hover:text-carbon shrink-0"
            title="Actualizar"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
        </div>

        <div className="p-5 flex-1">
          {isLoading ? (
            <div className="py-10 flex flex-col items-center gap-2 text-olivo">
              <Loader2 className="w-6 h-6 animate-spin" />
              <p className="text-xs font-semibold">Consultando calificaciones...</p>
            </div>
          ) : total === 0 ? (
            <div className="py-8 text-center space-y-2">
              <Sparkles className="w-8 h-8 mx-auto text-olivo/50" />
              <p className="text-sm font-bold text-carbon">Sin calificaciones aún</p>
              <p className="text-xs text-olivo max-w-xs mx-auto">
                Las calificaciones que registren los beneficiarios en la app aparecerán aquí.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Resumen: promedio y porcentaje de satisfechos */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-field bg-suave/60 px-3.5 py-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-olivo">Promedio</div>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-3xl font-black text-carbon tracking-tight tabular-nums">
                      {promedio !== null ? promedio.toFixed(1) : "—"}
                    </span>
                    <span className="text-xs font-bold text-olivo">/ 5</span>
                  </div>
                  {promedio !== null && <Estrellas valor={promedio} />}
                </div>
                <div className="rounded-field bg-suave/60 px-3.5 py-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-olivo">Satisfechos</div>
                  <div className="text-3xl font-black text-carbon tracking-tight tabular-nums mt-1">
                    {pctSatisfechos} %
                  </div>
                  <div className="text-[11px] text-olivo font-semibold">
                    {satisfechos} de {total} con 4 o 5 ★
                  </div>
                </div>
              </div>

              {/* Distribución por nivel */}
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-olivo mb-2">
                  Distribución de {total} {total === 1 ? "calificación" : "calificaciones"}
                </div>
                <ul className="space-y-2">
                  {niveles.map((item) => {
                    const pct = Math.round((item.total / total) * 100);
                    return (
                      <li
                        key={item.nivel}
                        className="grid grid-cols-[7.5rem_1fr_4.25rem] items-center gap-2.5 text-xs"
                        title={`${item.etiqueta}: ${item.total} (${pct} %)`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <span className="font-black text-carbon tabular-nums w-6 shrink-0">{item.nivel} ★</span>
                          <span className="text-olivo truncate">{item.etiqueta}</span>
                        </span>
                        <span className="h-2 rounded-full bg-suave overflow-hidden">
                          <span
                            className={`block h-full rounded-full ${COLOR_NIVEL[item.nivel]}`}
                            style={{ width: item.total > 0 ? `${Math.max(pct, 2)}%` : "0%" }}
                          />
                        </span>
                        <span className="text-right tabular-nums">
                          <strong className="text-carbon">{item.total}</strong>
                          <span className="text-olivo"> · {pct}%</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-linea/70 flex items-center justify-between gap-2 text-xs">
          <span className="text-olivo">
            {actualizados > 0 ? (
              <>
                <strong className="text-carbon">{actualizados}</strong> cambiaron su calificación
              </>
            ) : (
              "Encuesta activa en la app"
            )}
          </span>
          <button
            type="button"
            onClick={() => setIsDetailOpen(true)}
            className="inline-flex items-center gap-0.5 font-bold text-guinda hover:underline cursor-pointer"
          >
            Ver detalle
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <DetalleSatisfaccionModal isOpen={isDetailOpen} onClose={() => setIsDetailOpen(false)} />
    </>
  );
}
