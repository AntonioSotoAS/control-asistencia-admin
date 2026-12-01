export type SeguimientoTipo =
  | "en_curso"
  | "cumple"
  | "alerta"
  | "incumplimiento"
  | "culminado";

export interface SesionFechaBeneficiario {
  id: number;
  numero?: number | null;
  fecha?: string | null;
  asistio?: boolean;
}

export interface BeneficiarioHito {
  id: number;
  titulo: string;
  fecha: string | null;
  sesiones_requeridas: number;
  asistencias: number;
  progreso: number; // 0 a 100
  completado: boolean;
  revision: string | null;
  estado: string;
  sesiones?: SesionFechaBeneficiario[];
}

export interface BeneficiarioUsuario {
  id: number;
  identificador: string;
  rol: string;
  estado: "activo" | "inactivo" | string;
}

export interface Beneficiario {
  id: number;
  nombre: string;
  dni: string;
  email?: string | null;
  telefono?: string | null;
  expediente?: string | null;
  juzgado?: string | null;
  seguimiento?: SeguimientoTipo | string | null;
  consentimiento_aceptado: boolean;
  consentimiento_fecha?: string | null;
  firma_digital?: string | null;
  usuario?: BeneficiarioUsuario | null;
  hito?: BeneficiarioHito | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface BeneficiarioFilterParams {
  q?: string;
  seguimiento?: string;
  estado?: string;
  page?: number;
  limit?: number;
}

export interface BeneficiariosPaginacion {
  total: number;
  page: number;
  limit: number;
  current_page: number;
  per_page: number;
  last_page: number;
  has_more_pages: boolean;
  from: number | null;
  to: number | null;
}

export interface BeneficiariosResumen {
  total: number;
  en_curso: number;
  alertas: number;
  cumplen: number;
}

export interface BeneficiariosListado {
  items: Beneficiario[];
  pagination: BeneficiariosPaginacion;
  resumen: BeneficiariosResumen;
}
