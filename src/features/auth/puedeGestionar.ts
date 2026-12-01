import type { UserProfile } from "./types/auth.types";

/** Admin, superadmin, asistente y juez gestionan el padrón de beneficiarios. */
export function puedeGestionarBeneficiarios(user: UserProfile | null | undefined): boolean {
  const rol = String(user?.rol ?? "").toLowerCase();
  return rol === "admin" || rol === "superadmin" || rol === "asistente" || rol === "juez";
}

export function esSuperadmin(user: UserProfile | null | undefined): boolean {
  return String(user?.rol ?? "").toLowerCase().trim() === "superadmin";
}

export function esAdministrador(user: UserProfile | null | undefined): boolean {
  const rol = String(user?.rol ?? "").toLowerCase().trim();
  return rol === "admin" || rol === "superadmin";
}
