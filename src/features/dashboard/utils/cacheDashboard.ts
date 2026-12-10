/**
 * Política de caché del dashboard.
 *
 * El dashboard vuelve a pedir datos solo cuando:
 *  - el usuario pulsa "Actualizar datos";
 *  - se registra un cambio desde el panel (asistencia, justificación, sesiones,
 *    validación…): las mutaciones invalidan las etiquetas y RTK Query refresca solo lo afectado;
 *  - el dato tiene más de `refrescarTrasSegundos` al entrar en la pantalla
 *    (mientras tanto se muestra el dato guardado y se actualiza en segundo plano).
 * Volver a la pestaña del navegador ya no dispara consultas.
 */

/** Endpoints que usa el dashboard y que se guardan entre recargas. */
const ENDPOINTS_DASHBOARD = new Set([
  "getHitosDashboard",
  "getPersonas",
  "getJustificaciones",
  "getReporteSatisfaccion",
]);

export const CACHE_DASHBOARD = {
  /** Al entrar al dashboard, los datos con más de 5 min se refrescan en segundo plano. */
  refrescarTrasSegundos: 5 * 60,
  /** Tiempo que el dato sigue en memoria después de salir del dashboard. */
  mantenerEnMemoriaSegundos: 10 * 60,
  /** Antigüedad máxima de un dato guardado para mostrarlo tras recargar la página. */
  maxEdadPersistidaMs: 30 * 60 * 1000,
  /** Solo las consultas del dashboard sin filtros (no las búsquedas de otras pantallas). */
  persistir: (endpointName: string, args: unknown) =>
    ENDPOINTS_DASHBOARD.has(endpointName) && args === undefined,
};

/** Opciones para los hooks de consulta del dashboard. */
export const OPCIONES_CONSULTA_DASHBOARD = {
  refetchOnMountOrArgChange: CACHE_DASHBOARD.refrescarTrasSegundos,
  refetchOnFocus: false,
} as const;
