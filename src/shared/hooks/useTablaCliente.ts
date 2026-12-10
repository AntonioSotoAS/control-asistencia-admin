import { useMemo, useState } from "react";

export type DireccionOrden = "asc" | "desc";
export interface OrdenTabla<K extends string = string> {
  clave: K;
  direccion: DireccionOrden;
}

type ValorOrden = string | number | null | undefined;

const comparadorTexto = new Intl.Collator("es", { sensitivity: "base", numeric: true });

function comparar(a: ValorOrden, b: ValorOrden): number {
  // Los vacíos siempre al final, sin importar la dirección.
  const vacioA = a === null || a === undefined || a === "";
  const vacioB = b === null || b === undefined || b === "";
  if (vacioA || vacioB) return vacioA === vacioB ? 0 : vacioA ? 1 : -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return comparadorTexto.compare(String(a), String(b));
}

/** Minúsculas y sin tildes, para búsquedas tolerantes ("Pérez" = "perez"). */
export function normalizarTexto(valor: unknown): string {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

interface Opciones<T, K extends string> {
  items: T[];
  /** Valor por el que se ordena cada columna. */
  valores: Record<K, (item: T) => ValorOrden>;
  /** Orden cuando el usuario no eligió columna. */
  ordenInicial?: (a: T, b: T) => number;
  porPaginaInicial?: number;
}

/**
 * Orden por columnas y paginación en el cliente para listas ya cargadas.
 * Mantiene la página dentro de rango cuando cambia la cantidad de filas.
 */
export function useTablaCliente<T, K extends string>({
  items,
  valores,
  ordenInicial,
  porPaginaInicial = 25,
}: Opciones<T, K>) {
  const [orden, setOrden] = useState<OrdenTabla<K> | null>(null);
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPaginaState] = useState(porPaginaInicial);

  const ordenados = useMemo(() => {
    if (!orden) return ordenInicial ? [...items].sort(ordenInicial) : items;
    const obtener = valores[orden.clave];
    const signo = orden.direccion === "asc" ? 1 : -1;
    // Se calcula cada valor una sola vez (no en cada comparación).
    return items
      .map((item, indice) => ({ item, indice, valor: obtener(item) }))
      .sort((a, b) => {
        const vacioA = a.valor === null || a.valor === undefined || a.valor === "";
        const vacioB = b.valor === null || b.valor === undefined || b.valor === "";
        if (vacioA !== vacioB) return vacioA ? 1 : -1;
        return signo * comparar(a.valor, b.valor) || a.indice - b.indice;
      })
      .map((fila) => fila.item);
    // `valores` y `ordenInicial` son definiciones estáticas de cada tabla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, orden]);

  const total = ordenados.length;
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const paginaActual = Math.min(pagina, totalPaginas);
  const desde = total === 0 ? 0 : (paginaActual - 1) * porPagina + 1;
  const hasta = Math.min(total, paginaActual * porPagina);

  const filasPagina = useMemo(
    () => ordenados.slice((paginaActual - 1) * porPagina, paginaActual * porPagina),
    [ordenados, paginaActual, porPagina],
  );

  /** Clic en un encabezado: ascendente → descendente → sin orden. */
  const ordenarPor = (clave: K) => {
    setOrden((actual) => {
      if (!actual || actual.clave !== clave) return { clave, direccion: "asc" };
      if (actual.direccion === "asc") return { clave, direccion: "desc" };
      return null;
    });
    setPagina(1);
  };

  const setPorPagina = (n: number) => {
    setPorPaginaState(n);
    setPagina(1);
  };

  return {
    filasPagina,
    orden,
    ordenarPor,
    pagina: paginaActual,
    setPagina,
    totalPaginas,
    porPagina,
    setPorPagina,
    total,
    desde,
    hasta,
  };
}
