import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui";

export interface FechaSesionItem {
  id?: number;
  numero?: number | null;
  fecha?: string | null;
  asistio?: boolean;
}

function fechaLegible(valor?: string | null) {
  if (!valor) return "";
  const dia = valor.includes("T") ? valor.split("T")[0] : valor.slice(0, 10);
  const [anio, mes, diaMes] = dia.split("-");
  if (!anio || !mes || !diaMes) return valor;
  return `${diaMes}/${mes}/${anio}`;
}

export function FechasSesionesLista({
  requeridas,
  sesiones,
  onProgramar,
}: {
  requeridas: number;
  sesiones: FechaSesionItem[];
  onProgramar?: () => void;
}) {
  const ordenadas = [...sesiones].sort(
    (a, b) => Number(a.numero || 0) - Number(b.numero || 0),
  );
  const total = Math.max(requeridas, ordenadas.length, 0);
  const tieneNumeros = ordenadas.some((sesion) => sesion.numero);
  const filas = Array.from({ length: total }, (_, indice) => {
    if (!tieneNumeros) return ordenadas[indice] || null;
    return ordenadas.find((sesion) => Number(sesion.numero) === indice + 1) || null;
  });
  const conFecha = ordenadas.filter((sesion) => Boolean(sesion.fecha)).length;

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-extrabold text-carbon flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-guinda" />
            Fechas de las sesiones
          </h4>
          <p className="text-xs text-olivo mt-0.5">
            {conFecha} de {total || requeridas || 0} con fecha. Las que ya tienen asistencia quedan fijas.
          </p>
        </div>
        {onProgramar && (
          <Button variant="primary" size="sm" onClick={onProgramar} className="bg-[#562599] hover:bg-[#471e7f] text-white font-bold shrink-0">
            Programar fechas
          </Button>
        )}
      </div>

      {total === 0 ? (
        <p className="text-xs text-olivo">Todavía no hay un número de sesiones. Regístralo para poder programar las fechas.</p>
      ) : (
        <ul className="divide-y divide-linea border border-linea rounded-field bg-white">
          {filas.map((sesion, indice) => {
            const asistio = Boolean(sesion?.asistio);
            const fecha = fechaLegible(sesion?.fecha);
            return (
              <li key={sesion?.id || `sesion-${indice}`} className="px-3 py-2 flex items-center justify-between gap-3 text-sm">
                <span className="font-bold text-carbon">Sesión {sesion?.numero || indice + 1}</span>
                <span className="text-carbon">{fecha || "Sin fecha"}</span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    asistio
                      ? "bg-emerald-700 text-white"
                      : fecha
                        ? "bg-sky-700 text-white"
                        : "bg-amber-700 text-white"
                  }`}
                >
                  {asistio ? "Asistió" : fecha ? "Programada" : "Por programar"}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
