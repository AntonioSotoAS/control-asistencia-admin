import { sileo, type SileoOptions } from "sileo";

/**
 * Mensajes del sistema (toasts) de toda la aplicación, sobre la librería sileo.
 * El <Toaster /> global está montado en App.tsx.
 *
 * Uso:
 *   notify.success("Rol actualizado correctamente.");
 *   notify.error(mensajeDeError(err, "No se pudo guardar."));
 *   notify.warning("Revise las fechas.", "Fechas incompletas");
 */

type Extra = Omit<SileoOptions, "title" | "description" | "type">;

const TITULOS = {
  success: "Operación exitosa",
  error: "Ocurrió un error",
  warning: "Atención",
  info: "Información",
} as const;

function crear(tipo: keyof typeof TITULOS) {
  return (descripcion: string, titulo?: string, extra?: Extra) =>
    sileo[tipo]({
      title: titulo ?? TITULOS[tipo],
      description: descripcion,
      ...extra,
    });
}

export const notify = {
  success: crear("success"),
  error: crear("error"),
  warning: crear("warning"),
  info: crear("info"),
  /** Muestra "cargando" mientras la promesa está pendiente y luego éxito o error. */
  promise: <T>(
    promesa: Promise<T> | (() => Promise<T>),
    textos: { cargando: string; exito: string | ((data: T) => string); error?: string },
  ) =>
    sileo.promise(promesa, {
      loading: { title: "Procesando", description: textos.cargando },
      success: (data: T) => ({
        title: TITULOS.success,
        description: typeof textos.exito === "function" ? textos.exito(data) : textos.exito,
      }),
      error: (err: unknown) => ({
        title: TITULOS.error,
        description: mensajeDeError(err, textos.error),
      }),
    }),
  dismiss: (id: string) => sileo.dismiss(id),
  clear: () => sileo.clear(),
};

/** Extrae el mensaje de error que devuelve el backend (RTK Query o axios). */
export function mensajeDeError(
  err: unknown,
  porDefecto = "No se pudo completar la operación. Intente nuevamente.",
): string {
  const e = err as {
    data?: { message?: string; mensaje?: string };
    response?: { data?: { message?: string; mensaje?: string } };
    status?: number | string;
  };
  const data = e?.data ?? e?.response?.data;
  if (data?.message || data?.mensaje) return (data.message || data.mensaje) as string;
  if (e?.status === "FETCH_ERROR") return "No hay conexión con el servidor. Verifique su red.";
  return porDefecto;
}
