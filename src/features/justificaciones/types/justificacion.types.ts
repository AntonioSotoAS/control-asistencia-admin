export interface PersonaJustificacion {
  id: number;
  nombre?: string;
  dni?: string;
  expediente?: string | null;
  telefono?: string | null;
  email?: string | null;
}

export interface SesionJustificacion {
  id: number;
  fecha?: string;
  hito_id?: number;
  hito?: {
    id: number;
    nombre?: string;
  };
}

export interface JustificacionesPaginacion {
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

export interface JustificacionesListado {
  items: Justificacion[];
  pagination: JustificacionesPaginacion;
  resumen: { pendientes: number };
}

export interface ListarJustificacionesParams {
  q?: string;
  estado?: string;
  page?: number;
  limit?: number;
}

export type EstadoJustificacion =
  | "ENVIADA"
  | "PENDIENTE"
  | "EN_REVISION"
  | "ACEPTADA"
  | "APROBADA"
  | "OBSERVADA"
  | "RECHAZADA"
  | string;

export interface Justificacion {
  id: number;
  persona_id?: number;
  sesion_id?: number | null;
  fecha: string;
  motivo: string;
  archivo?: string | null;
  archivo_url?: string | null;
  estado?: EstadoJustificacion;
  observacion?: string | null;
  created_at?: string;
  updated_at?: string;

  // Relaciones retornadas por el backend
  persona?: PersonaJustificacion;
  sesion?: SesionJustificacion;

  // Propiedades auxiliares para la interfaz
  beneficiarioNombre?: string;
  beneficiarioDni?: string;
  hitoNombre?: string;
  sustentoDocUrl?: string;
  fechaSolicitud?: string;
}

export interface RegistrarJustificacionPayload {
  fecha: string;
  motivo: string;
  persona_id?: number | null;
  sesion_id?: number | null;
  archivo?: File | null;
}

export interface ApiErrorResponse {
  message?: string;
  mensaje?: string;
  errors?: Record<string, string[]>;
}
