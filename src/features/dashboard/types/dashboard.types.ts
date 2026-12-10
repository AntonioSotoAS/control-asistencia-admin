import type { Persona } from "@/features/personas/types/persona.types";
import type { SesionAsistencia } from "@/features/asistencias/types/asistencia.types";
import type { Justificacion } from "@/features/justificaciones/types/justificacion.types";
import type { BeneficiarioHitoInfo, SesionHitoAdmin } from "@/features/hitos/types/hito.types";

export type EstadoJustificacionAlerta = "SIN_JUSTIFICAR" | "PENDIENTE" | "JUSTIFICADA";

export interface AlertaInasistencia {
  id: string | number;
  sesionId?: number;
  personaId?: number;
  nombre: string;
  dni: string;
  telefono?: string | null;
  email?: string | null;
  expediente?: string | null;
  juzgado?: string | null;
  seguimiento?: string | null;
  tipo: "FALTA" | "TARDANZA";
  fecha: string;
  hora?: string;
  hitoNombre: string;
  estadoJustificacion: EstadoJustificacionAlerta;
  justificacionId?: number;
  personaCompleta?: Persona;
  sesionOriginal?: SesionAsistencia;
  justificacionOriginal?: Justificacion;
}

/**
 * Situación de un beneficiario respecto a las sesiones que debe cumplir.
 * - CUMPLIDO: asistió a todas las sesiones requeridas.
 * - CERCA: le faltan 1 o 2 sesiones.
 * - EN_CURSO: le faltan 3 o más sesiones.
 * - SIN_HITO: no tiene sesiones asignadas.
 */
export type CategoriaCumplimiento = "CUMPLIDO" | "CERCA" | "EN_CURSO" | "SIN_HITO";

export interface SesionDashboard extends SesionHitoAdmin {
  /** Fecha limpia YYYY-MM-DD. */
  dia: string;
}

export interface CumplimientoBeneficiario {
  /** Clave estable: id del hito o persona. */
  key: string;
  hitoId: number | null;
  personaId: number;
  persona: BeneficiarioHitoInfo;
  hitoNombre: string;
  requeridas: number;
  asistidas: number;
  restantes: number;
  porcentaje: number;
  revision: string;
  categoria: CategoriaCumplimiento;
  /** Próxima sesión programada (hoy o futura) aún no asistida. */
  proximaSesion: SesionDashboard | null;
  /** Sesiones pendientes que aún no tienen fecha futura agendada. */
  sinFechaFutura: boolean;
  /** Sesiones pasadas sin asistencia ni justificación aprobada. */
  faltasSinJustificar: number;
  enRiesgo: boolean;
}

export interface SesionAgenda {
  key: string;
  sesion: SesionDashboard;
  beneficiario: CumplimientoBeneficiario;
}
