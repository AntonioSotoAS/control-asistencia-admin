import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { TableHead } from "@/components/ui";
import { cn } from "@/shared/utils/cn";
import type { OrdenTabla } from "@/shared/hooks/useTablaCliente";

interface EncabezadoOrdenableProps<K extends string> {
  clave: K;
  orden?: OrdenTabla<K> | null;
  onOrdenar?: (clave: K) => void;
  className?: string;
  children: React.ReactNode;
}

/** Encabezado de columna que ordena al hacer clic. Sin `onOrdenar` es un encabezado normal. */
export function EncabezadoOrdenable<K extends string>({
  clave,
  orden,
  onOrdenar,
  className,
  children,
}: EncabezadoOrdenableProps<K>) {
  if (!onOrdenar) return <TableHead className={className}>{children}</TableHead>;

  const activa = orden?.clave === clave;
  const direccion = activa ? orden?.direccion : undefined;
  const Icono = direccion === "asc" ? ArrowUp : direccion === "desc" ? ArrowDown : ArrowUpDown;

  return (
    <TableHead
      className={className}
      aria-sort={direccion === "asc" ? "ascending" : direccion === "desc" ? "descending" : "none"}
    >
      <button
        type="button"
        onClick={() => onOrdenar(clave)}
        className={cn(
          "inline-flex items-center gap-1 uppercase tracking-wider font-semibold transition-colors cursor-pointer",
          activa ? "text-guinda" : "hover:text-carbon",
        )}
        title="Ordenar por esta columna"
      >
        {children}
        <Icono className={cn("w-3.5 h-3.5 shrink-0", activa ? "opacity-100" : "opacity-40")} />
      </button>
    </TableHead>
  );
}

interface PaginadorProps {
  pagina: number;
  totalPaginas: number;
  total: number;
  desde: number;
  hasta: number;
  porPagina: number;
  onPagina: (pagina: number) => void;
  onPorPagina?: (porPagina: number) => void;
  opcionesPorPagina?: number[];
  etiqueta?: string;
  className?: string;
}

/** Barra de paginación: rango mostrado, filas por página y navegación. */
export function Paginador({
  pagina,
  totalPaginas,
  total,
  desde,
  hasta,
  porPagina,
  onPagina,
  onPorPagina,
  opcionesPorPagina = [10, 25, 50, 100],
  etiqueta = "registros",
  className,
}: PaginadorProps) {
  if (total === 0) return null;

  const boton =
    "h-8 min-w-8 px-2 inline-flex items-center justify-center rounded-field border border-linea bg-white text-xs font-bold text-carbon transition hover:bg-suave disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer";

  return (
    <div
      className={cn(
        "bg-white rounded-tile border border-linea/80 shadow-xs px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-olivo",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span>
          Mostrando <strong className="text-carbon">{desde}</strong>–<strong className="text-carbon">{hasta}</strong> de{" "}
          <strong className="text-carbon">{total}</strong> {etiqueta}
        </span>
        {onPorPagina && (
          <label className="inline-flex items-center gap-1.5">
            Filas por página
            <select
              value={porPagina}
              onChange={(e) => onPorPagina(Number(e.target.value))}
              className="h-8 rounded-field border border-linea bg-white px-2 text-xs font-bold text-carbon focus:outline-none focus:border-guinda"
            >
              {opcionesPorPagina.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <nav className="flex items-center gap-1" aria-label="Paginación">
        <button type="button" className={boton} onClick={() => onPagina(1)} disabled={pagina <= 1} title="Primera página">
          <ChevronsLeft className="w-4 h-4" />
        </button>
        <button type="button" className={boton} onClick={() => onPagina(pagina - 1)} disabled={pagina <= 1} title="Página anterior">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="px-2 font-semibold">
          Página <strong className="text-carbon">{pagina}</strong> de <strong className="text-carbon">{totalPaginas}</strong>
        </span>
        <button type="button" className={boton} onClick={() => onPagina(pagina + 1)} disabled={pagina >= totalPaginas} title="Página siguiente">
          <ChevronRight className="w-4 h-4" />
        </button>
        <button type="button" className={boton} onClick={() => onPagina(totalPaginas)} disabled={pagina >= totalPaginas} title="Última página">
          <ChevronsRight className="w-4 h-4" />
        </button>
      </nav>
    </div>
  );
}
