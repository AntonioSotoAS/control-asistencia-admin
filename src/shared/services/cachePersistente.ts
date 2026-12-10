/**
 * Caché persistente de RTK Query en sessionStorage.
 *
 * Guarda solo las consultas que se indican (p. ej. las del dashboard) para que,
 * al recargar la página, los datos aparezcan al instante sin llamar al API.
 * Cada consulta conserva su hora original de llegada, así que las opciones
 * `refetchOnMountOrArgChange` de cada pantalla deciden cuándo volver a pedirla.
 * Las mutaciones siguen invalidando por etiquetas como siempre.
 *
 * Se usa sessionStorage (no localStorage) porque los datos son personales:
 * se borran al cerrar la pestaña, igual que el token.
 */

export const REHIDRATAR_CACHE = "api/rehidratarCache";

const VERSION = 1;

type Etiquetas = Record<string, Record<string, string[]>>;

interface EntradaConsulta {
  status?: string;
  endpointName?: string;
  originalArgs?: unknown;
  fulfilledTimeStamp?: number;
}

interface EstadoApi {
  queries: Record<string, EntradaConsulta | undefined>;
  provided?: { tags?: Etiquetas; keys?: Record<string, unknown> };
}

interface CacheGuardado {
  v: number;
  usuario: string;
  queries: Record<string, EntradaConsulta>;
  provided: { tags: Etiquetas; keys: Record<string, unknown> };
}

interface StoreMinimo {
  getState: () => unknown;
  dispatch: (accion: { type: string; payload?: unknown }) => unknown;
  subscribe: (listener: () => void) => () => void;
}

export interface OpcionesCachePersistente {
  /** Clave en sessionStorage. */
  clave: string;
  /** Edad máxima de un dato guardado para volver a mostrarlo. */
  maxEdadMs: number;
  /** Qué consultas se guardan. */
  persistir: (endpointName: string, args: unknown) => boolean;
  /** Identifica al usuario: el caché de un usuario nunca se muestra a otro. */
  usuarioActual: () => string | null;
  reducerPath?: string;
}

function leer(clave: string): CacheGuardado | null {
  try {
    const crudo = sessionStorage.getItem(clave);
    if (!crudo) return null;
    const datos = JSON.parse(crudo) as CacheGuardado;
    return datos?.v === VERSION ? datos : null;
  } catch {
    return null;
  }
}

function borrar(clave: string) {
  try {
    sessionStorage.removeItem(clave);
  } catch {
    // sessionStorage no disponible: no hay nada que borrar.
  }
}

/** Copia las etiquetas (tags) que proveen las consultas indicadas. */
function etiquetasDe(provided: EstadoApi["provided"], claves: Set<string>) {
  const tags: Etiquetas = {};
  const keys: Record<string, unknown> = {};
  for (const [tipo, porId] of Object.entries(provided?.tags ?? {})) {
    for (const [id, consultas] of Object.entries(porId)) {
      const propias = consultas.filter((c) => claves.has(c));
      if (propias.length === 0) continue;
      (tags[tipo] ??= {})[id] = propias;
    }
  }
  for (const clave of claves) {
    if (provided?.keys?.[clave]) keys[clave] = provided.keys[clave];
  }
  return { tags, keys };
}

/**
 * Restaura el caché guardado (si es del mismo usuario y no está vencido) y
 * empieza a guardar los cambios. Llamar una sola vez, justo después de crear el store.
 */
export function activarCachePersistente(store: StoreMinimo, opciones: OpcionesCachePersistente) {
  if (typeof window === "undefined" || typeof sessionStorage === "undefined") return;
  const { clave, maxEdadMs, persistir, usuarioActual, reducerPath = "api" } = opciones;

  // 1. Rehidratar
  const guardado = leer(clave);
  const usuario = usuarioActual();
  if (guardado && usuario && guardado.usuario === usuario) {
    const limite = Date.now() - maxEdadMs;
    const queries: Record<string, EntradaConsulta> = {};
    for (const [k, entrada] of Object.entries(guardado.queries)) {
      if ((entrada.fulfilledTimeStamp ?? 0) >= limite) queries[k] = entrada;
    }
    const claves = new Set(Object.keys(queries));
    if (claves.size > 0) {
      store.dispatch({
        type: REHIDRATAR_CACHE,
        payload: { queries, mutations: {}, provided: etiquetasDe(guardado.provided, claves) },
      });
    }
  } else if (guardado) {
    borrar(clave);
  }

  // 2. Guardar cuando cambian las consultas (agrupado para no escribir en cada render).
  let ultimas: EstadoApi["queries"] | undefined;
  let temporizador: number | undefined;

  const guardar = () => {
    temporizador = undefined;
    const usuarioAhora = usuarioActual();
    if (!usuarioAhora) {
      borrar(clave);
      return;
    }
    const api = (store.getState() as Record<string, EstadoApi>)[reducerPath];
    const queries: Record<string, EntradaConsulta> = {};
    for (const [k, entrada] of Object.entries(api.queries)) {
      if (
        entrada?.status === "fulfilled" &&
        entrada.endpointName &&
        persistir(entrada.endpointName, entrada.originalArgs)
      ) {
        queries[k] = entrada;
      }
    }
    const claves = new Set(Object.keys(queries));
    if (claves.size === 0) {
      borrar(clave);
      return;
    }
    const datos: CacheGuardado = {
      v: VERSION,
      usuario: usuarioAhora,
      queries,
      provided: etiquetasDe(api.provided, claves),
    };
    try {
      sessionStorage.setItem(clave, JSON.stringify(datos));
    } catch {
      // Sin espacio o almacenamiento bloqueado: se sigue funcionando solo con memoria.
      borrar(clave);
    }
  };

  store.subscribe(() => {
    const api = (store.getState() as Record<string, EstadoApi>)[reducerPath];
    if (!api || api.queries === ultimas) return;
    ultimas = api.queries;
    if (temporizador === undefined) temporizador = window.setTimeout(guardar, 800);
  });
}
