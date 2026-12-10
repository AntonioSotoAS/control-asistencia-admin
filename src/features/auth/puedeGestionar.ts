import type { UserProfile } from "./types/auth.types";

/** Admin, superadmin, asistente y juez gestionan el padrón de beneficiarios. */
export function puedeGestionarBeneficiarios(user: UserProfile | null | undefined): boolean {
  const rol = String(user?.rol ?? "").toLowerCase();
  return rol === "admin" || rol === "superadmin" || rol === "asistente" || rol === "juez";
}

/**
 * Puede cambiar la contraseña de una cuenta con el rol indicado (misma regla que el backend):
 * admin y superadmin, cualquier cuenta; asistente y juez, solo las de beneficiarios.
 */
export function puedeCambiarContrasena(
  user: UserProfile | null | undefined,
  rolCuenta: string | null | undefined,
): boolean {
  if (esAdministrador(user)) return true;
  const rol = String(user?.rol ?? "").toLowerCase().trim();
  return (rol === "asistente" || rol === "juez") && String(rolCuenta ?? "").toLowerCase().trim() === "beneficiario";
}

export function esSuperadmin(user: UserProfile | null | undefined): boolean {
  return String(user?.rol ?? "").toLowerCase().trim() === "superadmin";
}

export function esAdministrador(user: UserProfile | null | undefined): boolean {
  const rol = String(user?.rol ?? "").toLowerCase().trim();
  return rol === "admin" || rol === "superadmin";
}
