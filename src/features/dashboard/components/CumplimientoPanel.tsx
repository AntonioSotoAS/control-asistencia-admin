import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { rutaBeneficiario } from "@/features/beneficiarios/utils/rutas";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Badge,
} from "@/components/ui";
import { Search, Phone, MessageCircle, CalendarX, CheckCircle2, ExternalLink } from "lucide-react";
import { useDebounce } from "@/shared/hooks/useDebounce";
import { useTablaCliente, normalizarTexto } from "@/shared/hooks/useTablaCliente";
import { EncabezadoOrdenable, Paginador } from "@/shared/components/TablaControles";
import type { CumplimientoBeneficiario } from "../types/dashboard.types";
import { formatearFecha } from "../utils/formato";

export type VistaCumplimiento = "CUMPLIDO" | "CERCA" | "RIESGO" | "EN_CURSO" | "SIN_HITO";

type FiltroRevision = "TODOS" | "pendiente" | "valida" | "observada";

type ClaveOrden = "nombre" | "expediente" | "avance" | "detalle";

const VALORES_ORDEN: Record<ClaveOrden, (b: CumplimientoBeneficiario) => string | number | null> = {
  nombre: (b) => b.persona.nombre,
  expediente: (b) => b.persona.expediente ?? null,
  avance: (b) => b.porcentaje,
  detalle: (b) => (b.categoria === "CUMPLIDO" ? b.revision : (b.proximaSesion?.dia ?? null)),
};

interface CumplimientoPanelProps {
  beneficiarios: CumplimientoBeneficiario[];
  vista: VistaCumplimiento;
  onVistaChange: (vista: VistaCumplimiento) => void;
  isLoading?: boolean;
  className?: string;
}

const VISTAS: { key: VistaCumplimiento; label: string; activo: string }[] = [
  { key: "CUMPLIDO", label: "Cumplieron", activo: "bg-emerald-700 text-white" },
  { key: "CERCA", label: "Cerca de cumplir", activo: "bg-sky-700 text-white" },
  { key: "RIESGO", label: "En riesgo", activo: "bg-rose-700 text-white" },
  { key: "EN_CURSO", label: "Todos en curso", activo: "bg-carbon text-white" },
  { key: "SIN_HITO", label: "Sin sesiones", activo: "bg-olivo text-white" },
];

const DESCRIPCION: Record<VistaCumplimiento, string> = {
  CUMPLIDO: "Asistieron a todas sus sesiones requeridas. Valida su hito para emitir el reporte.",
  CERCA: "Les faltan 1 o 2 sesiones para cumplir. Confirma que asistan a su próxima fecha.",
  RIESGO: "Tienen faltas sin justificar o sesiones pendientes sin fecha agendada.",
  EN_CURSO: "Todos los beneficiarios que aún no completan sus sesiones, ordenados por avance.",
  SIN_HITO: "Beneficiarios sin sesiones asignadas.",
};

function filtrarPorVista(items: CumplimientoBeneficiario[], vista: VistaCumplimiento) {
  switch (vista) {
    case "CUMPLIDO":
      return items.filter((b) => b.categoria === "CUMPLIDO");
    case "CERCA":
      return items.filter((b) => b.categoria === "CERCA");
    case "RIESGO":
      return items.filter((b) => b.enRiesgo);
    case "EN_CURSO":
      return items.filter((b) => b.categoria === "CERCA" || b.categoria === "EN_CURSO");
    case "SIN_HITO":
      return items.filter((b) => b.categoria === "SIN_HITO");
  }
}

function RevisionBadge({ revision }: { revision: string }) {
  if (revision === "valida") return <Badge variant="success">Validado</Badge>;
  if (revision === "observada") return <Badge variant="danger">Observado</Badge>;
  return <Badge variant="warning">Por validar</Badge>;
}

function Contacto({ b }: { b: CumplimientoBeneficiario }) {
  const tel = b.persona.telefono ? b.persona.telefono.replace(/\D/g, "") : "";
  if (!tel) return <span className="text-[11px] text-olivo/70 italic">Sin teléfono</span>;
  const mensaje =
    b.categoria === "CUMPLIDO"
      ? `Estimado(a) ${b.persona.nombre}, le escribimos de SIGMA-T para informarle que ha completado sus sesiones requeridas.`
      : `Estimado(a) ${b.persona.nombre}, le escribimos de SIGMA-T para recordarle que le ${
          b.restantes === 1 ? "falta 1 sesión" : `faltan ${b.restantes} sesiones`
        } para cumplir su compromiso${
          b.proximaSesion ? `. Su próxima sesión es el ${formatearFecha(b.proximaSesion.dia)}` : ""
        }.`;
  return (
    <div className="flex items-center gap-1.5">
      <a
        href={`tel:${tel}`}
        className="inline-flex items-center gap-1 font-mono font-bold text-xs text-carbon hover:text-guinda bg-suave/80 px-2 py-1 rounded border border-linea/60"
        title="Llamar"
      >
        <Phone className="w-3 h-3 text-guinda shrink-0" />
        {b.persona.telefono}
      </a>
      <a
        href={`https://wa.me/51${tel}?text=${encodeURIComponent(mensaje)}`}
        target="_blank"
        rel="noreferrer"
        className="p-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition"
        title="Escribir por WhatsApp"
      >
        <MessageCircle className="w-3.5 h-3.5" />
      </a>
    </div>
  );
}

export function CumplimientoPanel({
  beneficiarios,
  vista,
  onVistaChange,
  isLoading,
  className = "",
}: CumplimientoPanelProps) {
  const navigate = useNavigate();
  const [busqueda, setBusqueda] = useState("");
  const [revision, setRevision] = useState<FiltroRevision>("TODOS");
  const termino = normalizarTexto(useDebounce(busqueda, 250));

  const conteos = useMemo(() => {
    const c = {} as Record<VistaCumplimiento, number>;
    VISTAS.forEach((v) => (c[v.key] = filtrarPorVista(beneficiarios, v.key).length));
    return c;
  }, [beneficiarios]);

  const cumplidos = useMemo(() => beneficiarios.filter((b) => b.categoria === "CUMPLIDO"), [beneficiarios]);
  const conteoRevision = useMemo(
    () => ({
      pendiente: cumplidos.filter((b) => b.revision !== "valida" && b.revision !== "observada").length,
      valida: cumplidos.filter((b) => b.revision === "valida").length,
      observada: cumplidos.filter((b) => b.revision === "observada").length,
    }),
    [cumplidos],
  );

  const filas = useMemo(() => {
    let lista = filtrarPorVista(beneficiarios, vista);
    if (vista === "CUMPLIDO" && revision !== "TODOS") {
      lista = lista.filter((b) =>
        revision === "pendiente"
          ? b.revision !== "valida" && b.revision !== "observada"
          : b.revision === revision,
      );
    }
    if (termino) {
      lista = lista.filter((b) =>
        [b.persona.nombre, b.persona.dni, b.persona.expediente, b.persona.telefono].some((v) =>
          normalizarTexto(v).includes(termino),
        ),
      );
    }
    return [...lista].sort((a, b) => {
      if (vista === "RIESGO") return b.faltasSinJustificar - a.faltasSinJustificar || a.restantes - b.restantes;
      if (vista === "CERCA" || vista === "EN_CURSO") {
        return (
          a.restantes - b.restantes ||
          (a.proximaSesion?.dia ?? "9999").localeCompare(b.proximaSesion?.dia ?? "9999")
        );
      }
      return a.persona.nombre.localeCompare(b.persona.nombre);
    });
  }, [beneficiarios, vista, revision, termino]);

  const tabla = useTablaCliente<CumplimientoBeneficiario, ClaveOrden>({
    items: filas,
    valores: VALORES_ORDEN,
    porPaginaInicial: 10,
  });

  // Al cambiar de vista (también desde las tarjetas KPI) se vuelve a la primera página.
  const [vistaPrevia, setVistaPrevia] = useState(vista);
  if (vistaPrevia !== vista) {
    setVistaPrevia(vista);
    tabla.setPagina(1);
  }

  return (
    <div className={`bg-white rounded-tile border border-linea/80 shadow-xs overflow-hidden flex flex-col ${className}`}>
      <div className="p-5 border-b border-linea/70 bg-[#fdfdfc] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-black text-carbon tracking-tight">Cumplimiento de sesiones</h3>
          <p className="text-xs text-olivo">{DESCRIPCION[vista]}</p>
        </div>
        <div className="relative w-full sm:w-auto sm:min-w-[260px]">
          <Search className="w-4 h-4 text-olivo/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Buscar por nombre, DNI o expediente..."
            value={busqueda}
            onChange={(e) => {
              setBusqueda(e.target.value);
              tabla.setPagina(1);
            }}
            className="w-full text-xs font-semibold bg-suave/80 border border-linea rounded-field pl-10 pr-4 py-2.5 text-carbon placeholder:text-carbon/40 focus:outline-none focus:border-guinda focus:bg-white transition"
          />
        </div>
      </div>

      <div
        className="px-5 py-3 border-b border-linea/60 bg-suave/30 flex items-center gap-2 overflow-x-auto"
        data-tour="dashboard-vistas"
      >
        {VISTAS.map((v) => (
          <button
            key={v.key}
            type="button"
            onClick={() => onVistaChange(v.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              vista === v.key ? `${v.activo} shadow-xs` : "bg-white text-olivo hover:text-carbon border border-linea/80"
            }`}
          >
            {v.label} ({conteos[v.key]})
          </button>
        ))}
      </div>

      {vista === "CUMPLIDO" && (
        <div className="px-5 py-2.5 border-b border-linea/60 flex items-center gap-2 overflow-x-auto text-xs">
          <span className="font-bold text-olivo mr-1">Revisión:</span>
          {(
            [
              ["TODOS", `Todos (${cumplidos.length})`],
              ["pendiente", `Por validar (${conteoRevision.pendiente})`],
              ["valida", `Validados (${conteoRevision.valida})`],
              ["observada", `Observados (${conteoRevision.observada})`],
            ] as [FiltroRevision, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setRevision(key);
                tabla.setPagina(1);
              }}
              className={`px-2.5 py-1 rounded-md font-semibold whitespace-nowrap cursor-pointer transition ${
                revision === key ? "bg-emerald-50 text-emerald-800 border border-emerald-300" : "text-olivo hover:text-carbon"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="p-16 text-center text-olivo text-xs font-semibold">Calculando avance de sesiones...</div>
      ) : filas.length === 0 ? (
        <div className="p-14 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-500/50 mx-auto" />
          <p className="text-sm font-bold text-carbon">
            {termino ? "Sin resultados para la búsqueda" : "No hay beneficiarios en esta categoría"}
          </p>
        </div>
      ) : (
        <>
          <div className="flex-1">
          <Table>
            <TableHeader>
              <TableRow>
                <EncabezadoOrdenable clave="nombre" orden={tabla.orden} onOrdenar={tabla.ordenarPor}>
                  Beneficiario
                </EncabezadoOrdenable>
                <EncabezadoOrdenable clave="expediente" orden={tabla.orden} onOrdenar={tabla.ordenarPor}>
                  Expediente
                </EncabezadoOrdenable>
                {vista !== "SIN_HITO" && (
                  <EncabezadoOrdenable clave="avance" orden={tabla.orden} onOrdenar={tabla.ordenarPor}>
                    Avance
                  </EncabezadoOrdenable>
                )}
                {vista !== "SIN_HITO" && (
                  <EncabezadoOrdenable clave="detalle" orden={tabla.orden} onOrdenar={tabla.ordenarPor}>
                    {vista === "CUMPLIDO" ? "Revisión" : "Próxima sesión"}
                  </EncabezadoOrdenable>
                )}
                <TableHead>Contacto</TableHead>
                <TableHead className="text-right">Acción</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tabla.filasPagina.map((b) => (
                <TableRow key={b.key} className="hover:bg-suave/40">
                  <TableCell>
                    <Link
                      to={rutaBeneficiario({ id: b.personaId, dni: b.persona.dni })}
                      className="font-extrabold text-sm text-carbon hover:text-guinda hover:underline block"
                      title="Ver sesiones del beneficiario"
                    >
                      {b.persona.nombre}
                    </Link>
                    <span className="font-mono text-[11px] font-semibold text-olivo">DNI {b.persona.dni}</span>
                  </TableCell>
                  <TableCell className="max-w-[170px]">
                    <span className="font-mono text-xs font-bold text-carbon block truncate">
                      {b.persona.expediente || "—"}
                    </span>
                    <span className="text-[11px] text-olivo block truncate">{b.persona.juzgado || ""}</span>
                  </TableCell>
                  {vista !== "SIN_HITO" && (
                    <TableCell className="min-w-[150px]">
                      <div className="flex items-center justify-between text-[11px] font-bold text-carbon">
                        <span className="tabular-nums">
                          {b.asistidas} de {b.requeridas}
                        </span>
                        <span className="text-olivo">
                          {b.restantes === 0 ? "Completo" : `Faltan ${b.restantes}`}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-suave overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            b.porcentaje >= 100 ? "bg-emerald-600" : b.enRiesgo ? "bg-rose-600" : "bg-sky-600"
                          }`}
                          style={{ width: `${Math.max(b.porcentaje, 3)}%` }}
                        />
                      </div>
                      {b.faltasSinJustificar > 0 && (
                        <span className="mt-1 block text-[11px] font-bold text-rose-700">
                          {b.faltasSinJustificar} falta(s) sin justificar
                        </span>
                      )}
                    </TableCell>
                  )}
                  {vista !== "SIN_HITO" && (
                    <TableCell>
                      {vista === "CUMPLIDO" ? (
                        <RevisionBadge revision={b.revision} />
                      ) : b.proximaSesion ? (
                        <span className="text-xs font-bold text-carbon">
                          {formatearFecha(b.proximaSesion.dia)}
                          {b.proximaSesion.hora ? ` · ${b.proximaSesion.hora.slice(0, 5)}` : ""}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700">
                          <CalendarX className="w-3.5 h-3.5" />
                          Sin fecha agendada
                        </span>
                      )}
                      {vista !== "CUMPLIDO" && b.proximaSesion && b.sinFechaFutura && (
                        <span className="block text-[11px] text-rose-700 font-semibold">Faltan fechas por agendar</span>
                      )}
                    </TableCell>
                  )}
                  <TableCell>
                    <Contacto b={b} />
                  </TableCell>
                  <TableCell className="text-right">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(rutaBeneficiario({ id: b.personaId, dni: b.persona.dni }, "sesiones"))
                      }
                      className="inline-flex items-center gap-1 text-xs font-bold text-guinda hover:underline cursor-pointer"
                      title={
                        vista === "CUMPLIDO" && b.revision !== "valida"
                          ? "Validar en la pestaña Sesiones"
                          : "Ver sesiones del beneficiario"
                      }
                    >
                      {vista === "CUMPLIDO" && b.revision !== "valida"
                        ? "Validar"
                        : vista === "SIN_HITO" || b.sinFechaFutura
                          ? "Agendar"
                          : "Ver hito"}
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </div>
          <Paginador
            pagina={tabla.pagina}
            totalPaginas={tabla.totalPaginas}
            total={tabla.total}
            desde={tabla.desde}
            hasta={tabla.hasta}
            porPagina={tabla.porPagina}
            onPagina={tabla.setPagina}
            onPorPagina={tabla.setPorPagina}
            opcionesPorPagina={[10, 25, 50]}
            etiqueta="beneficiarios"
            className="rounded-none! border-x-0! border-b-0! shadow-none!"
          />
        </>
      )}
    </div>
  );
}
