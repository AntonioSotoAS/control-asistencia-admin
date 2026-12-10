import type { Beneficiario } from "../types/beneficiario.types";

export type SeccionBeneficiarios = "padron" | "sesiones" | "asistencias" | "justificaciones";

/**
 * Enlace a la pantalla de Beneficiarios con una persona seleccionada.
 * La selección (`persona` + `dni`) se conserva al cambiar entre las 4 pestañas.
 */
export function rutaBeneficiario(
  persona: { id: number; dni?: string | null },
  seccion: SeccionBeneficiarios = "sesiones",
): string {
  const params = new URLSearchParams();
  if (seccion !== "padron") params.set("seccion", seccion);
  params.set("persona", String(persona.id));
  const dni = persona.dni?.trim();
  if (dni && dni !== "—") params.set("dni", dni);
  return `/beneficiarios?${params.toString()}`;
}

/** Beneficiario seleccionado en la pantalla de Beneficiarios (se comparte entre sus 4 pestañas). */
export interface PersonaSeleccionada {
  id: number;
  dni?: string;
  /** Datos completos si ya se conocen: evitan volver a buscarlos al cambiar de pestaña. */
  datos?: Beneficiario;
}

/** Clave en sessionStorage: la selección sigue al volver a Beneficiarios desde el menú. */
export const CLAVE_SELECCION_BENEFICIARIO = "sigmat-beneficiario-seleccionado";

export function leerSeleccionGuardada(): { id: number; dni?: string } | null {
  try {
    const crudo = sessionStorage.getItem(CLAVE_SELECCION_BENEFICIARIO);
    const valor = crudo ? (JSON.parse(crudo) as { id?: unknown; dni?: unknown }) : null;
    if (!valor || typeof valor.id !== "number" || valor.id <= 0) return null;
    return { id: valor.id, dni: typeof valor.dni === "string" ? valor.dni : undefined };
  } catch {
    return null;
  }
}

export function guardarSeleccion(persona: { id: number; dni?: string } | null): void {
  try {
    if (persona) sessionStorage.setItem(CLAVE_SELECCION_BENEFICIARIO, JSON.stringify({ id: persona.id, dni: persona.dni }));
    else sessionStorage.removeItem(CLAVE_SELECCION_BENEFICIARIO);
  } catch {
    // Sin almacenamiento: la selección vive solo en la URL.
  }
}
