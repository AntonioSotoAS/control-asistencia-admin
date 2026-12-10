import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui";

/** Esqueletos de carga de la pantalla de Asistencias: imitan la forma del contenido real. */

const repetir = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Tarjetas de resultados de la búsqueda de beneficiarios. */
export function BeneficiariosSkeleton({ cantidad = 6 }: { cantidad?: number }) {
  return (
    <>
      {repetir(cantidad).map((i) => (
        <div
          key={i}
          aria-hidden
          className="p-3.5 rounded-tile bg-white border border-linea/80 flex flex-col justify-between"
        >
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-20 shrink-0" />
            </div>
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-3/5" />
          </div>
          <div className="mt-3 pt-2.5 border-t border-linea/60 flex items-center justify-between">
            <Skeleton className="h-4 w-16 rounded-full" />
            <Skeleton className="h-3.5 w-20" />
          </div>
        </div>
      ))}
    </>
  );
}

/** Tarjetas de hitos de control del beneficiario. */
export function HitosSkeleton({ cantidad = 3 }: { cantidad?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3" aria-busy="true" aria-label="Cargando hitos">
      {repetir(cantidad).map((i) => (
        <div key={i} aria-hidden className="p-3.5 rounded-tile border border-linea bg-white">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-14 rounded-full" />
          </div>
          <Skeleton className="h-3 w-3/4 mt-2" />
          <div className="mt-3 pt-2 border-t border-linea/60 flex items-center justify-between">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

const COLUMNAS = ["# Sesión", "Beneficiario", "Hito de Control", "Fecha y Tipo", "Comprobante / Notas", "¿Asistió?", "Acciones"];

/** Tabla de sesiones con filas de relleno, manteniendo los encabezados reales. */
export function AsistenciasTablaSkeleton({ filas = 6 }: { filas?: number }) {
  return (
    <Table aria-busy="true" aria-label="Cargando sesiones">
      <TableHeader>
        <TableRow>
          {COLUMNAS.map((col, i) => (
            <TableHead key={col} className={i === COLUMNAS.length - 1 ? "text-right" : undefined}>
              {col}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {repetir(filas).map((i) => (
          <TableRow key={i} aria-hidden>
            <TableCell>
              <Skeleton className="h-6 w-8 rounded-full" />
            </TableCell>
            <TableCell>
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-36" />
                <Skeleton className="h-3 w-20" />
              </div>
            </TableCell>
            <TableCell>
              <Skeleton className="h-3.5 w-24" />
            </TableCell>
            <TableCell>
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-3 w-16" />
              </div>
            </TableCell>
            <TableCell>
              <Skeleton className="h-3.5 w-32" />
            </TableCell>
            <TableCell>
              <Skeleton className="h-5 w-14 rounded-full" />
            </TableCell>
            <TableCell>
              <div className="flex justify-end gap-1.5">
                <Skeleton className="h-8 w-8" />
                <Skeleton className="h-8 w-8" />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** Vista de un beneficiario preseleccionado (al llegar desde el panel) mientras se carga. */
export function PersonaSeleccionadaSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Cargando beneficiario">
      <div className="bg-white p-4 rounded-tile border border-linea/80 shadow-xs flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Skeleton className="w-11 h-11 rounded-full shrink-0" />
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-24" />
            </div>
            <Skeleton className="h-3 w-64" />
          </div>
        </div>
        <Skeleton className="h-8 w-40 hidden sm:block" />
      </div>
      <div className="bg-white p-4 rounded-tile border border-linea/80 shadow-xs space-y-3">
        <Skeleton className="h-3.5 w-56" />
        <HitosSkeleton />
      </div>
      <div className="bg-white rounded-tile border border-linea/80 shadow-xs overflow-hidden">
        <AsistenciasTablaSkeleton filas={4} />
      </div>
    </div>
  );
}
