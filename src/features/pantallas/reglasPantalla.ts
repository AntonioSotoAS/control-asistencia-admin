import type { Pantalla } from "./types/pantalla.types";

/** La visibilidad la marca el panel de pantallas para cualquier rol. */
export function pantallaVisibleParaRol(
  _codigoRol: string | null | undefined,
  _pantalla: Pick<Pantalla, "codigo" | "grupo">,
): boolean {
  return true;
}
