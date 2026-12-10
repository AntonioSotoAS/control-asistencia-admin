import { useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  LabelList,
} from "recharts";
import { TrendingUp } from "lucide-react";
import type { CumplimientoBeneficiario } from "../types/dashboard.types";

interface AvanceProgramaCardProps {
  beneficiarios: CumplimientoBeneficiario[];
  isLoading?: boolean;
}

/** Tramos de avance: un solo tono (verde) de claro a oscuro según el avance. */
const TRAMOS = [
  { tramo: "0–24 %", min: 0, max: 24, color: "#34d399" },
  { tramo: "25–49 %", min: 25, max: 49, color: "#10b981" },
  { tramo: "50–74 %", min: 50, max: 74, color: "#059669" },
  { tramo: "75–99 %", min: 75, max: 99, color: "#047857" },
  { tramo: "100 %", min: 100, max: 100, color: "#065f46" },
];

interface FilaTramo {
  tramo: string;
  beneficiarios: number;
  color: string;
}

function TooltipTramo({ active, payload }: { active?: boolean; payload?: { payload: FilaTramo }[] }) {
  if (!active || !payload?.length) return null;
  const fila = payload[0].payload;
  return (
    <div className="rounded-field border border-linea bg-white px-3 py-2 shadow-md text-xs">
      <div className="font-bold text-carbon">Avance {fila.tramo}</div>
      <div className="text-olivo mt-0.5">
        <span className="inline-block w-2 h-2 rounded-sm mr-1.5 align-middle" style={{ background: fila.color }} />
        {fila.beneficiarios} beneficiario(s)
      </div>
    </div>
  );
}

export function AvanceProgramaCard({ beneficiarios, isLoading }: AvanceProgramaCardProps) {
  const datos = useMemo(() => {
    const activos = beneficiarios.filter((b) => b.categoria !== "SIN_HITO");
    const requeridas = activos.reduce((s, b) => s + b.requeridas, 0);
    const asistidas = activos.reduce((s, b) => s + Math.min(b.asistidas, b.requeridas), 0);
    const cumplidos = activos.filter((b) => b.categoria === "CUMPLIDO").length;
    const tramos: FilaTramo[] = TRAMOS.map((t) => ({
      tramo: t.tramo,
      color: t.color,
      beneficiarios: activos.filter((b) => b.porcentaje >= t.min && b.porcentaje <= t.max).length,
    }));
    return {
      activos: activos.length,
      requeridas,
      asistidas,
      cumplidos,
      porcentaje: requeridas > 0 ? Math.round((asistidas / requeridas) * 100) : 0,
      tramos,
    };
  }, [beneficiarios]);

  return (
    <div className="bg-white rounded-tile border border-linea/80 shadow-xs p-5" data-tour="dashboard-avance">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
          <TrendingUp className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-base font-black text-carbon tracking-tight">Avance total del programa</h3>
          <p className="text-xs text-olivo">Sesiones asistidas sobre requeridas y beneficiarios por tramo de avance</p>
        </div>
      </div>

      {isLoading ? (
        <div className="py-16 text-center text-xs font-semibold text-olivo">Calculando avance...</div>
      ) : datos.activos === 0 ? (
        <div className="py-16 text-center text-xs text-olivo">Aún no hay beneficiarios con sesiones asignadas.</div>
      ) : (
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-5 gap-6 items-center">
          <div className="lg:col-span-2 space-y-4">
            <div>
              <div className="text-5xl font-black text-carbon tracking-tight tabular-nums">{datos.porcentaje} %</div>
              <div className="text-xs font-semibold text-olivo mt-1">
                {datos.asistidas.toLocaleString("es-PE")} de {datos.requeridas.toLocaleString("es-PE")} sesiones
                asistidas
              </div>
            </div>
            <div
              className="h-3 rounded-full bg-suave overflow-hidden"
              role="progressbar"
              aria-valuenow={datos.porcentaje}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Avance total de sesiones"
            >
              <div className="h-full rounded-full bg-emerald-700" style={{ width: `${datos.porcentaje}%` }} />
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-field bg-suave/60 px-3 py-2">
                <dt className="text-olivo font-semibold">Completaron</dt>
                <dd className="text-lg font-black text-carbon tabular-nums">
                  {datos.cumplidos}
                  <span className="text-xs font-semibold text-olivo"> / {datos.activos}</span>
                </dd>
              </div>
              <div className="rounded-field bg-suave/60 px-3 py-2">
                <dt className="text-olivo font-semibold">Sesiones por cumplir</dt>
                <dd className="text-lg font-black text-carbon tabular-nums">
                  {(datos.requeridas - datos.asistidas).toLocaleString("es-PE")}
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-olivo mb-2">
              Beneficiarios por tramo de avance
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={datos.tramos} margin={{ top: 20, right: 8, left: -16, bottom: 0 }} barCategoryGap="28%">
                  <CartesianGrid vertical={false} stroke="#e7e5e0" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="tramo"
                    tickLine={false}
                    axisLine={{ stroke: "#d6d3cc" }}
                    tick={{ fontSize: 11, fill: "#6b6b5e" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "#6b6b5e" }}
                  />
                  <Tooltip content={<TooltipTramo />} cursor={{ fill: "rgba(0,0,0,0.04)" }} />
                  <Bar dataKey="beneficiarios" radius={[4, 4, 0, 0]} maxBarSize={56}>
                    {datos.tramos.map((t) => (
                      <Cell key={t.tramo} fill={t.color} />
                    ))}
                    <LabelList dataKey="beneficiarios" position="top" style={{ fontSize: 11, fontWeight: 700, fill: "#2b2b26" }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
