import type { HitoAdmin, SesionHitoAdmin } from "@/features/hitos/types/hito.types";
import type { Justificacion } from "@/features/justificaciones/types/justificacion.types";
import type { Persona } from "@/features/personas/types/persona.types";
import type {
  AlertaInasistencia,
  CategoriaCumplimiento,
  CumplimientoBeneficiario,
  EstadoJustificacionAlerta,
  SesionAgenda,
  SesionDashboard,
} from "../types/dashboard.types";

/** Sesiones restantes a partir de las cuales se considera "cerca de cumplir". */
export const UMBRAL_CERCA = 2;

/** Fecha local de hoy en formato YYYY-MM-DD. */
export function hoyISO(base: Date = new Date()): string {
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, "0");
  const d = String(base.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function sumarDias(iso: string, dias: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return hoyISO(new Date(y, m - 1, d + dias));
}

function limpiarFecha(fecha?: string | null): string {
  if (!fecha) return "";
  const dia = fecha.split("T")[0].split(" ")[0];
  return /^\d{4}-\d{2}-\d{2}$/.test(dia) ? dia : "";
}

function estadoSesion(s: SesionHitoAdmin): string {
  return (s.estado || "").toUpperCase();
}

export function sesionAsistida(s: SesionHitoAdmin): boolean {
  const e = estadoSesion(s);
  return Boolean(s.asistio) || e.includes("PRESENTE") || e.includes("ASISTIO") || e.includes("TARDANZA");
}

function esTardanza(s: SesionHitoAdmin): boolean {
  return estadoSesion(s).includes("TARDANZA");
}

function estadoJustificacion(j?: Justificacion): EstadoJustificacionAlerta {
  if (!j) return "SIN_JUSTIFICAR";
  const e = (j.estado || "PENDIENTE").toUpperCase();
  if (e.includes("APROBAD") || e.includes("ACEPTAD")) return "JUSTIFICADA";
  if (e.includes("RECHAZAD")) return "SIN_JUSTIFICAR";
  return "PENDIENTE";
}

export function justificacionEstaPendiente(j: Justificacion): boolean {
  const e = (j.estado || "PENDIENTE").toUpperCase();
  return !["APROBAD", "ACEPTAD", "RECHAZAD", "OBSERVAD"].some((k) => e.includes(k));
}

/**
 * Indexa justificaciones por sesión y, como respaldo, por persona + fecha
 * (nunca solo por fecha, para no mezclar beneficiarios).
 */
function indexarJustificaciones(justificaciones: Justificacion[]) {
  const porSesion = new Map<number, Justificacion>();
  const porPersonaFecha = new Map<string, Justificacion>();
  justificaciones.forEach((j) => {
    const sesionId = j.sesion_id ?? j.sesion?.id;
    if (sesionId) porSesion.set(Number(sesionId), j);
    const personaId = j.persona_id ?? j.persona?.id;
    const dia = limpiarFecha(j.sesion?.fecha || j.fecha);
    if (personaId && dia) porPersonaFecha.set(`${personaId}|${dia}`, j);
  });
  return (sesion: SesionHitoAdmin, personaId: number) =>
    porSesion.get(sesion.id) ?? porPersonaFecha.get(`${personaId}|${limpiarFecha(sesion.fecha)}`);
}

export interface ResultadoCumplimiento {
  beneficiarios: CumplimientoBeneficiario[];
  alertas: AlertaInasistencia[];
  agenda: SesionAgenda[];
}

export function calcularCumplimiento(
  hitos: HitoAdmin[],
  justificaciones: Justificacion[],
  personas: Persona[],
  hoy: string = hoyISO(),
  diasAgenda = 7,
): ResultadoCumplimiento {
  const buscarJustificacion = indexarJustificaciones(justificaciones);
  const personasPorId = new Map(personas.map((p) => [p.id, p]));
  const finAgenda = sumarDias(hoy, diasAgenda - 1);

  const beneficiarios: CumplimientoBeneficiario[] = [];
  const alertas: AlertaInasistencia[] = [];
  const agenda: SesionAgenda[] = [];

  hitos.forEach((h) => {
    const personaPadron = personasPorId.get(h.persona_id);
    const persona = {
      id: h.persona_id,
      nombre: h.persona?.nombre || personaPadron?.nombre || `Beneficiario #${h.persona_id}`,
      dni: h.persona?.dni || personaPadron?.dni || "—",
      email: h.persona?.email ?? personaPadron?.email ?? null,
      telefono: h.persona?.telefono ?? personaPadron?.telefono ?? null,
      expediente: h.persona?.expediente ?? personaPadron?.expediente ?? null,
      juzgado: h.persona?.juzgado ?? personaPadron?.juzgado ?? null,
      seguimiento: h.persona?.seguimiento ?? personaPadron?.seguimiento ?? null,
    };

    const tieneHito = Boolean(h.tiene_hito && h.id !== null);
    const sesiones: SesionDashboard[] = (h.sesiones || [])
      .map((s) => ({ ...s, dia: limpiarFecha(s.fecha) }))
      .sort((a, b) => (a.dia || "9999").localeCompare(b.dia || "9999"));

    const requeridas = tieneHito ? Math.max(0, h.sesiones_requeridas || 0) : 0;
    const asistidasDetalle = sesiones.filter(sesionAsistida).length;
    const asistidas = Math.max(h.sesiones_completadas || 0, asistidasDetalle);
    const restantes = Math.max(0, requeridas - asistidas);
    const porcentaje = requeridas > 0 ? Math.min(100, Math.round((asistidas / requeridas) * 100)) : 0;

    let categoria: CategoriaCumplimiento;
    if (!tieneHito || requeridas === 0) categoria = "SIN_HITO";
    else if (restantes === 0) categoria = "CUMPLIDO";
    else if (restantes <= UMBRAL_CERCA) categoria = "CERCA";
    else categoria = "EN_CURSO";

    const futuras = sesiones.filter((s) => s.dia && s.dia >= hoy && !sesionAsistida(s));
    const proximaSesion = futuras[0] ?? null;
    const sinFechaFutura = categoria !== "SIN_HITO" && categoria !== "CUMPLIDO" && futuras.length < restantes;

    const hitoNombre = h.nombre || "Sesión de control";
    let faltasSinJustificar = 0;

    sesiones.forEach((s) => {
      if (!s.dia || s.dia >= hoy) return;
      const asistio = sesionAsistida(s);
      const tardanza = esTardanza(s);
      if (asistio && !tardanza) return;

      const just = buscarJustificacion(s, h.persona_id);
      const estadoJust = estadoJustificacion(just);
      if (!asistio && estadoJust !== "JUSTIFICADA") faltasSinJustificar += 1;

      alertas.push({
        id: `${h.id ?? "p" + h.persona_id}-${s.id}`,
        sesionId: s.id,
        personaId: h.persona_id,
        nombre: persona.nombre,
        dni: persona.dni,
        telefono: persona.telefono,
        email: persona.email,
        expediente: persona.expediente,
        juzgado: persona.juzgado,
        seguimiento: persona.seguimiento,
        tipo: asistio ? "TARDANZA" : "FALTA",
        fecha: s.dia,
        hora: s.hora || undefined,
        hitoNombre: s.numero ? `${hitoNombre} · Sesión ${s.numero}` : hitoNombre,
        estadoJustificacion: estadoJust,
        justificacionId: just?.id,
        personaCompleta: personaPadron,
        justificacionOriginal: just,
      });
    });

    const item: CumplimientoBeneficiario = {
      key: h.id !== null ? `h-${h.id}` : `p-${h.persona_id}`,
      hitoId: h.id,
      personaId: h.persona_id,
      persona,
      hitoNombre,
      requeridas,
      asistidas,
      restantes,
      porcentaje,
      revision: h.revision,
      categoria,
      proximaSesion,
      sinFechaFutura,
      faltasSinJustificar,
      enRiesgo: categoria !== "CUMPLIDO" && categoria !== "SIN_HITO" && (faltasSinJustificar > 0 || sinFechaFutura),
    };
    beneficiarios.push(item);

    sesiones.forEach((s) => {
      if (s.dia && s.dia >= hoy && s.dia <= finAgenda) {
        agenda.push({ key: `${item.key}-${s.id}`, sesion: s, beneficiario: item });
      }
    });
  });

  alertas.sort((a, b) => b.fecha.localeCompare(a.fecha));
  agenda.sort(
    (a, b) =>
      a.sesion.dia.localeCompare(b.sesion.dia) ||
      (a.sesion.hora || "").localeCompare(b.sesion.hora || ""),
  );

  return { beneficiarios, alertas, agenda };
}
