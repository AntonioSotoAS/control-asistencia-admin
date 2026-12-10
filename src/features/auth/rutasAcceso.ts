import type { UserProfile } from "./types/auth.types";

/** Códigos de pantalla del usuario, en minúsculas. */
export function codigosPantallas(user: UserProfile | null | undefined): string[] {
  return (user?.pantallas || []).map((codigo) => String(codigo).toLowerCase());
}

/** Indica si la ruta está entre las pantallas asignadas al usuario. */
export function rutaPermitida(path: string, codigos: string[]): boolean {
  const tiene = (...alias: string[]) => alias.some((codigo) => codigos.includes(codigo));
  return (
    (path === "/" && tiene("dashboard")) ||
    (path.startsWith("/beneficiarios") && tiene("beneficiarios")) ||
    (path.startsWith("/hitos") && tiene("hitos")) ||
    ((path.startsWith("/expedientes") || path.startsWith("/actos-procesales")) &&
      tiene("expedientes", "expediente", "actos-procesales", "actos_procesales", "actosprocesales")) ||
    ((path.startsWith("/cuentas") || path.startsWith("/usuarios") || path.startsWith("/personas") || path.startsWith("/cuentas-acceso")) &&
      tiene("usuarios", "cuentas", "cuentas-acceso", "cuentas_acceso", "personas")) ||
    (path.startsWith("/roles") && tiene("roles")) ||
    (path.startsWith("/pantallas") && tiene("pantallas")) ||
    (path.startsWith("/faqs") && tiene("faqs")) ||
    (path.startsWith("/asistencias") && tiene("asistencias", "beneficiarios")) ||
    (path.startsWith("/justificaciones") && tiene("justificaciones", "beneficiarios"))
  );
}

/** Pantalla principal del usuario: dashboard, beneficiarios o, si no tiene ninguna, "". */
export function pantallaPrincipal(codigos: string[]): string {
  if (codigos.includes("dashboard")) return "/";
  if (codigos.includes("beneficiarios")) return "/beneficiarios";
  return "";
}

/** Destino tras iniciar sesión (o al volver a /login con la sesión abierta). */
export function rutaInicio(user: UserProfile | null | undefined, desde?: string): string {
  return pantallaPrincipal(codigosPantallas(user)) || desde || "/";
}
