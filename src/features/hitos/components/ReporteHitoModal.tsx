import { useRef, useState } from "react";
import { Modal, Button } from "@/components/ui";
import { Printer, AlertTriangle, Loader2 } from "lucide-react";
import { useGetHitoAdminByIdQuery } from "../services/hitosApi";
import type { HitoAdmin } from "../types/hito.types";

/* ------------------------------------------------------------------ */
/* Datos institucionales (ajustar aquí si cambian)                     */
/* ------------------------------------------------------------------ */
const INSTITUCION = {
  poder: "PODER JUDICIAL DEL PERÚ",
  corte: "CORTE SUPERIOR DE JUSTICIA DEL SANTA",
  dependencia: "Módulo Integrado de Justicia de Familia",
  siglas: "MIF-CSJSA/PJ",
  sede: "Chimbote",
  cargoFirmante: "Especialista Responsable del Control de Asistencia",
};

/* Hoja de estilos única: se usa en la vista previa y en la impresión,
   de modo que el PDF resultante sea idéntico a lo que se ve en pantalla. */
const DOC_CSS = `
  .doc-csj {
    font-family: "Times New Roman", Times, serif;
    color: #000;
    background: #fff;
    font-size: 11.5pt;
    line-height: 1.5;
  }
  .doc-csj * { box-sizing: border-box; }
  .doc-csj .enc { text-align: center; padding-bottom: 8px; border-bottom: 2.5px double #000; }
  .doc-csj .enc-poder { font-size: 10pt; font-weight: bold; letter-spacing: 2px; }
  .doc-csj .enc-corte { font-size: 13pt; font-weight: bold; letter-spacing: 0.5px; margin-top: 1px; }
  .doc-csj .enc-dep { font-size: 10.5pt; font-style: italic; margin-top: 1px; }
  .doc-csj .numero { text-align: right; font-size: 10.5pt; font-weight: bold; margin-top: 18px; }
  .doc-csj .titulo {
    text-align: center; font-size: 13pt; font-weight: bold; text-decoration: underline;
    text-underline-offset: 3px; letter-spacing: 1px; margin: 20px 0 22px;
  }
  .doc-csj p { margin: 0 0 12px; text-align: justify; }
  .doc-csj .sangria { text-indent: 1.25cm; }
  .doc-csj .hace-constar { font-weight: bold; letter-spacing: 1px; margin: 4px 0 12px; }
  .doc-csj h3 { font-size: 11pt; font-weight: bold; text-transform: uppercase; margin: 20px 0 6px; }
  .doc-csj table { width: 100%; border-collapse: collapse; font-size: 10pt; margin-bottom: 6px; }
  .doc-csj th, .doc-csj td { border: 1px solid #000; padding: 4px 7px; vertical-align: top; }
  .doc-csj th { background: #e9e9e9; font-weight: bold; text-align: center; font-size: 9.5pt; text-transform: uppercase; }
  .doc-csj .t-datos td.lbl { width: 36%; font-weight: bold; background: #f3f3f3; }
  .doc-csj .c { text-align: center; }
  .doc-csj .mono { font-family: "Courier New", Courier, monospace; }
  .doc-csj tfoot td { font-weight: bold; background: #f3f3f3; }
  .doc-csj .nota { font-size: 10pt; font-style: italic; }
  .doc-csj .lugar-fecha { text-align: right; margin-top: 22px; }
  .doc-csj .firma { width: 280px; margin: 80px auto 0; text-align: center; page-break-inside: avoid; }
  .doc-csj .firma-linea { border-top: 1px solid #000; padding-top: 4px; font-size: 10.5pt; font-weight: bold; }
  .doc-csj .firma-cargo { font-size: 9.5pt; line-height: 1.35; }
  .doc-csj .pie {
    margin-top: 40px; padding-top: 6px; border-top: 1px solid #000;
    font-size: 8pt; text-align: center; line-height: 1.35;
  }
`;

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

/** "2026-03-05T..." -> "05/03/2026" (sin desfase de zona horaria). */
function fechaCorta(valor?: string | null): string {
  if (!valor) return "—";
  const [y, m, d] = valor.split("T")[0].split("-");
  return y && m && d ? `${d}/${m}/${y}` : valor;
}

/** "2026-03-05" -> "05 de marzo de 2026". */
function fechaLarga(valor?: string | null): string {
  if (!valor) return "—";
  const [y, m, d] = valor.split("T")[0].split("-").map(Number);
  if (!y || !m || !d) return valor;
  return `${String(d).padStart(2, "0")} de ${MESES[m - 1]} de ${y}`;
}

interface ReporteHitoModalProps {
  isOpen: boolean;
  onClose: () => void;
  hitoId: number | null;
  hitoFallback?: HitoAdmin | null;
}

export function ReporteHitoModal({
  isOpen,
  onClose,
  hitoId,
  hitoFallback,
}: ReporteHitoModalProps) {
  const printAreaRef = useRef<HTMLDivElement>(null);
  const [printing, setPrinting] = useState(false);

  const { data: hitoQuery, isLoading } = useGetHitoAdminByIdQuery(hitoId!, {
    skip: !isOpen || !hitoId,
  });

  if (!isOpen) return null;

  const hito = hitoQuery || hitoFallback;
  const persona = hito?.persona;
  const sesiones = hito?.sesiones || [];
  const total = hito?.sesiones_totales || hito?.sesiones_count || sesiones.length || 0;
  const asistidas = hito?.sesiones_completadas || hito?.asistencias_count || 0;
  const programadas = sesiones.filter((s) => !s.asistio && s.programada).length;
  const faltas = Math.max(0, total - asistidas - programadas);
  const porcentaje =
    hito?.porcentaje_avance ?? (total > 0 ? Math.round((asistidas / total) * 100) : 0);
  const isCumplido = porcentaje >= 100;
  const isValida = hito?.revision === "valida";
  const isObservada = hito?.revision === "observada";

  const hoy = new Date();
  const anio = hoy.getFullYear();
  const hoyIso = `${anio}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
  const fechaEmision = new Intl.DateTimeFormat("es-PE", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(hoy);

  const numeroConstancia = `CONSTANCIA N.° ${String(hito?.id ?? 0).padStart(5, "0")}-${anio}-${INSTITUCION.siglas}`;
  const correlativo = `REP-${hito?.id || "00"}-${persona?.dni || "00000000"}-${anio}`;

  const nombre = (persona?.nombre || "—").toUpperCase();
  const nombreHito = hito?.nombre || `Hito N.° ${hito?.id ?? "—"}`;

  const situacion = isCumplido && isValida
    ? "habiendo CUMPLIDO la totalidad de las sesiones requeridas, cumplimiento que ha sido verificado y declarado VÁLIDO por este Módulo"
    : isCumplido && isObservada
      ? "habiendo completado las sesiones requeridas; no obstante, el registro se encuentra OBSERVADO y pendiente de subsanación"
      : isCumplido
        ? "habiendo completado las sesiones requeridas, encontrándose el registro pendiente de revisión y validación por este Módulo"
        : "encontrándose el cumplimiento del hito EN CURSO a la fecha de emisión de la presente";

  /**
   * Imprime mediante un iframe oculto (no una ventana emergente).
   * La ventana emergente comparte el hilo de la app y, si no se cerraba,
   * dejaba la página congelada tras el diálogo de impresión.
   */
  const handlePrint = () => {
    if (!printAreaRef.current || printing) return;
    setPrinting(true);

    // Si quedó un iframe de una impresión anterior, se elimina.
    document.getElementById("print-frame-constancia")?.remove();

    const iframe = document.createElement("iframe");
    iframe.id = "print-frame-constancia";
    iframe.setAttribute("aria-hidden", "true");
    Object.assign(iframe.style, {
      position: "fixed",
      right: "0",
      bottom: "0",
      width: "0",
      height: "0",
      border: "0",
      opacity: "0",
      pointerEvents: "none",
    });

    let limpiado = false;
    const limpiar = () => {
      if (limpiado) return;
      limpiado = true;
      setTimeout(() => iframe.remove(), 500);
      setPrinting(false);
    };

    iframe.onload = () => {
      const win = iframe.contentWindow;
      if (!win) {
        limpiar();
        return;
      }
      win.addEventListener("afterprint", limpiar, { once: true });
      // Esperar a que el navegador termine de maquetar antes de abrir el diálogo.
      setTimeout(() => {
        try {
          win.focus();
          win.print();
        } catch (error) {
          console.error("[Constancia] Error al imprimir:", error);
        } finally {
          // Respaldo por si el navegador no emite afterprint (en Chrome print()
          // bloquea hasta cerrar el diálogo; en Firefox no, por eso el margen amplio).
          setTimeout(limpiar, 60000);
        }
      }, 150);
    };

    iframe.srcdoc = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Constancia_Cumplimiento_Hito_${persona?.dni || "beneficiario"}</title>
  <style>
    @page { size: A4 portrait; margin: 25mm 25mm 20mm 30mm; }
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body { margin: 0; padding: 0; background: #fff; }
    ${DOC_CSS}
  </style>
</head>
<body>
  <div class="doc-csj">${printAreaRef.current.innerHTML}</div>
</body>
</html>`;

    document.body.appendChild(iframe);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Constancia de Cumplimiento de Hito"
      description="Vista previa del documento oficial para su impresión, firma y archivo en el expediente."
      maxWidth="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="text-xs text-ink-secondary">
            Ref.: <span className="font-mono font-semibold">{correlativo}</span>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cerrar
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handlePrint}
              disabled={!hito || printing}
              leftIcon={
                printing ? (
                  <Loader2 className="w-4 h-4 text-white animate-spin" />
                ) : (
                  <Printer className="w-4 h-4 text-white" />
                )
              }
              className="bg-[#0c2340] hover:bg-[#08182c] text-white font-bold shadow-xs"
            >
              {printing ? "Preparando..." : "Imprimir / Guardar PDF"}
            </Button>
          </div>
        </div>
      }
    >
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-ink-secondary">
          <Loader2 className="w-8 h-8 animate-spin text-[#0c2340]" />
          <p className="text-xs font-semibold">Generando la constancia...</p>
        </div>
      ) : !hito ? (
        <div className="py-16 text-center text-ink-secondary">
          <AlertTriangle className="w-10 h-10 text-[#7f1d1d] mx-auto mb-2" />
          <p className="text-sm font-bold text-ink-primary">No se pudo cargar la información del hito.</p>
        </div>
      ) : (
        <div className="max-h-[70vh] overflow-y-auto bg-[#e5e5e5] px-1 sm:px-4 py-4 rounded">
          <style>{DOC_CSS}</style>

          {/* Hoja A4 */}
          <div
            className="doc-csj shadow-md"
            style={{ width: "210mm", maxWidth: "100%", minHeight: "297mm", margin: "0 auto", padding: "25mm 25mm 20mm 30mm" }}
          >
            <div ref={printAreaRef}>
              {/* Encabezado */}
              <div className="enc">
                <div className="enc-poder">{INSTITUCION.poder}</div>
                <div className="enc-corte">{INSTITUCION.corte}</div>
                <div className="enc-dep">{INSTITUCION.dependencia}</div>
              </div>

              <div className="numero">{numeroConstancia}</div>

              <div className="titulo">CONSTANCIA DE CUMPLIMIENTO DE ASISTENCIA</div>

              <p className="sangria">
                El que suscribe, {INSTITUCION.cargoFirmante} del {INSTITUCION.dependencia} de la{" "}
                {INSTITUCION.corte.replace("CORTE SUPERIOR DE JUSTICIA", "Corte Superior de Justicia")}, en mérito a
                los registros que obran en el Sistema de Control de Asistencia SIGMA-T:
              </p>

              <div className="hace-constar">HACE CONSTAR:</div>

              <p className="sangria">
                Que, don(ña) <b>{nombre}</b>, identificado(a) con D.N.I. N.° <b>{persona?.dni || "—"}</b>,
                parte en el Expediente N.° <b>{persona?.expediente || "—"}</b>, tramitado ante el{" "}
                <b>{persona?.juzgado || "Juzgado de Familia"}</b>, registra la asistencia a{" "}
                <b>{asistidas} de {total}</b> sesiones programadas correspondientes al hito «{nombreHito}»
                {hito.fecha ? <>, con fecha límite al {fechaLarga(hito.fecha)}</> : null}, lo que representa un
                avance del <b>{porcentaje} %</b>, {situacion}.
              </p>

              {/* I. Datos */}
              <h3>I. Datos del proceso</h3>
              <table className="t-datos">
                <tbody>
                  <tr><td className="lbl">Apellidos y nombres</td><td>{nombre}</td></tr>
                  <tr><td className="lbl">Documento de identidad</td><td className="mono">D.N.I. N.° {persona?.dni || "—"}</td></tr>
                  <tr><td className="lbl">Expediente judicial</td><td className="mono">{persona?.expediente || "No registrado"}</td></tr>
                  <tr><td className="lbl">Órgano jurisdiccional</td><td>{persona?.juzgado || "Juzgado de Familia"}</td></tr>
                  <tr><td className="lbl">Hito evaluado</td><td>{nombreHito}</td></tr>
                  <tr><td className="lbl">Fecha límite del hito</td><td>{fechaCorta(hito.fecha)}</td></tr>
                </tbody>
              </table>

              {/* II. Sesiones */}
              <h3>II. Registro de asistencia a sesiones</h3>
              {sesiones.length === 0 ? (
                <p className="nota">No se registran sesiones programadas para el presente hito.</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: "8%" }}>N.°</th>
                      <th style={{ width: "17%" }}>Fecha</th>
                      <th style={{ width: "17%" }}>Modalidad</th>
                      <th style={{ width: "18%" }}>Asistencia</th>
                      <th>Observaciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sesiones.map((s, idx) => {
                      const condicion = s.asistio ? "ASISTIÓ" : s.programada ? "PROGRAMADA" : "NO ASISTIÓ";
                      const tipo = s.tipo ? s.tipo.charAt(0).toUpperCase() + s.tipo.slice(1) : "Presencial";
                      return (
                        <tr key={s.id || idx}>
                          <td className="c">{String(s.numero || idx + 1).padStart(2, "0")}</td>
                          <td className="c">{fechaCorta(s.fecha)}</td>
                          <td className="c">{tipo}</td>
                          <td className="c"><b>{condicion}</b></td>
                          <td>{s.notas || s.observacion || "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={5}>
                        Requeridas: {total} &nbsp;|&nbsp; Asistidas: {asistidas} &nbsp;|&nbsp; Inasistencias: {faltas}
                        {programadas > 0 ? <> &nbsp;|&nbsp; Por realizar: {programadas}</> : null}
                        &nbsp;|&nbsp; Avance: {porcentaje} %
                      </td>
                    </tr>
                  </tfoot>
                </table>
              )}

              {hito.observacion_revision ? (
                <>
                  <h3>III. Observaciones de la revisión</h3>
                  <p>{hito.observacion_revision}</p>
                </>
              ) : null}

              <p className="sangria" style={{ marginTop: 18 }}>
                Se expide la presente constancia a solicitud de la parte interesada, para los fines que estime
                pertinentes.
              </p>

              <div className="lugar-fecha">
                {INSTITUCION.sede}, {fechaLarga(hoyIso)}.
              </div>

              {/* Firma */}
              <div className="firma">
                <div className="firma-linea">{INSTITUCION.cargoFirmante}</div>
                <div className="firma-cargo">
                  {INSTITUCION.dependencia}
                  <br />
                  Corte Superior de Justicia del Santa
                </div>
              </div>

              {/* Pie */}
              <div className="pie">
                Documento generado mediante el Sistema de Control de Asistencia SIGMA-T · Ref. {correlativo} · Emitido
                el {fechaEmision}.
                <br />
                Carece de validez sin la firma y el sello del funcionario responsable.
              </div>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
