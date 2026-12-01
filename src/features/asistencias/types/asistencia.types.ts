export type MetodoAsistencia = "PANEL_WEB" | "APP" | string;
export type EstadoAsistencia = "PRESENTE" | "TARDANZA" | "FALTA" | "JUSTIFICADO" | string;

export interface PersonaInfoAsistencia {
  id: number;
  nombre?: string;
  dni?: string;
  expediente?: string | null;
}

export interface HitoInfoAsistencia {
  id: number;
  nombre?: string;
}

export interface SesionAsistencia {
  id: number;
  persona_id?: number;
  hito_id?: number;
  numero?: number;
  fecha: string;
  hora?: string;
  tipo?: "presencial" | "virtual" | string;
  asistio?: boolean;
  programada?: boolean;
  comprobante?: string | null;
  comprobante_url?: string | null;
  notas?: string | null;
  estado?: EstadoAsistencia;
  metodo?: MetodoAsistencia;
  observacion?: string | null;
  created_at?: string;
  updated_at?: string;

  // Relaciones
  persona?: PersonaInfoAsistencia;
  hito?: HitoInfoAsistencia;

  // Propiedades formateadas para la UI
  beneficiarioNombre?: string;
  beneficiarioDni?: string;
  hitoNombre?: string;
}

export interface ListarSesionesParams {
  persona_id?: number;
  hito_id?: number;
  q?: string;
  page?: number;
  limit?: number;
}

export interface SesionesPaginacion {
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

export interface SesionesListado {
  items: SesionAsistencia[];
  pagination: SesionesPaginacion;
}

// Alias de retrocompatibilidad
export type Asistencia = SesionAsistencia;

export interface RegistrarSesionPayload {
  persona_id?: number;
  hito_id?: number;
  sesion_id?: number;
  numero?: number;
  fecha: string;
  hora?: string;
  tipo?: "presencial" | "virtual" | string;
  asistio?: boolean;
  notas?: string;
  observacion?: string;
  estado?: EstadoAsistencia;
  metodo?: MetodoAsistencia;
  dni?: string;
  hitoId?: string | number;
  comprobante?: File | null;
}

export interface ReprogramarFechaSesionPayload {
  id: number;
  fecha: string;
}

export type RegistroAsistenciaPayload = RegistrarSesionPayload;

export interface ApiErrorResponse {
  message?: string;
  mensaje?: string;
  errors?: Record<string, string[]>;
}
