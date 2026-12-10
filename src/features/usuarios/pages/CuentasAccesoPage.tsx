import { useState, useMemo, useDeferredValue } from "react";
import { useAppSelector } from "@/app/hooks";
import { puedeCambiarContrasena } from "@/features/auth/puedeGestionar";
import { CambiarContrasenaModal, type CuentaContrasena } from "../components/CambiarContrasenaModal";
import { PersonasTable, type ClaveOrdenPersona } from "@/features/personas/components/PersonasTable";
import { EliminarPersonaModal } from "@/features/personas/components/EliminarPersonaModal";
import { PersonaUsuarioModal } from "@/features/personas/components/PersonaUsuarioModal";
import { Button } from "@/components/ui";
import { UserCog, UserCheck, UserPlus, Search, RefreshCw, Filter } from "lucide-react";
import { cn } from "@/shared/utils/cn";
import { useTablaCliente, normalizarTexto } from "@/shared/hooks/useTablaCliente";
import { Paginador } from "@/shared/components/TablaControles";
import {
  useGetPersonasQuery,
  useEliminarPersonaMutation,
} from "@/features/personas/services/personasApi";
import type { Persona } from "@/features/personas/types/persona.types";
import { notify } from "@/shared/notify";

type RolFiltro = "TODOS" | "beneficiario" | "asistente" | "admin" | "juez";

/** Agrupa variantes del rol: admin / administrador / superadmin → "admin". */
function grupoRol(rol: unknown): string {
  const r = String(rol ?? "").trim().toLowerCase();
  if (r === "admin" || r === "administrador" || r === "superadmin") return "admin";
  return r;
}

// Definiciones estáticas (fuera del componente: no se recrean en cada render).
const VALORES_ORDEN_PERSONA: Record<ClaveOrdenPersona, (p: Persona) => string | number | null | undefined> = {
  id: (p) => p.id,
  dni: (p) => p.dni,
  nombre: (p) => p.nombre,
  expediente: (p) => p.expediente,
  seguimiento: (p) => p.seguimiento,
};

const ROLES_FILTRO: { id: RolFiltro; label: string }[] = [
  { id: "TODOS", label: "Todos" },
  { id: "beneficiario", label: "Beneficiario" },
  { id: "asistente", label: "Asistente" },
  { id: "admin", label: "Admin" },
  { id: "juez", label: "Juez" },
];

/**
 * Cuentas de acceso: padrón de personas con su cuenta vinculada.
 * Desde cada persona se crea su cuenta, se edita, se elimina o se cambia su contraseña.
 */
export function CuentasAccesoPage() {
  const authUser = useAppSelector((state) => state.auth.user);

  const [searchQuery, setSearchQuery] = useState("");
  const [rolFilter, setRolFilter] = useState<RolFiltro>("TODOS");
  // La búsqueda filtra en memoria: el input responde al instante y el
  // filtrado se hace con prioridad baja mientras se escribe.
  const busqueda = normalizarTexto(useDeferredValue(searchQuery));

  // Se pide la lista completa una sola vez; buscar o filtrar no vuelve a consultar al servidor.
  const {
    data: personasData,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetPersonasQuery();

  // Índice de búsqueda: texto normalizado y grupo de rol, calculados una vez por respuesta.
  const indicePersonas = useMemo(
    () =>
      (personasData ?? []).map((p) => ({
        item: p,
        rol: grupoRol(p.usuario?.rol),
        texto: normalizarTexto(
          [p.nombre, p.dni, p.expediente, p.juzgado, p.email, p.telefono, p.usuario?.identificador].join(" "),
        ),
      })),
    [personasData],
  );

  // 1) Búsqueda por texto
  const coincidencias = useMemo(
    () => (busqueda ? indicePersonas.filter((fila) => fila.texto.includes(busqueda)) : indicePersonas),
    [indicePersonas, busqueda],
  );

  // 2) Conteo por rol sobre el resultado de la búsqueda (insignias de los filtros)
  const roleCounts = useMemo(() => {
    const counts: Record<RolFiltro, number> = {
      TODOS: coincidencias.length,
      beneficiario: 0,
      asistente: 0,
      admin: 0,
      juez: 0,
    };
    for (const fila of coincidencias) {
      if (fila.rol in counts && fila.rol !== "TODOS") counts[fila.rol as RolFiltro]++;
    }
    return counts;
  }, [coincidencias]);

  // 3) Filtro por rol
  const personasFiltradas = useMemo(
    () =>
      (rolFilter === "TODOS" ? coincidencias : coincidencias.filter((fila) => fila.rol === rolFilter)).map(
        (fila) => fila.item,
      ),
    [coincidencias, rolFilter],
  );

  // Orden por columnas y paginación
  const tabla = useTablaCliente<Persona, ClaveOrdenPersona>({
    items: personasFiltradas,
    valores: VALORES_ORDEN_PERSONA,
  });

  const cambiarBusqueda = (valor: string) => {
    setSearchQuery(valor);
    tabla.setPagina(1);
  };

  const cambiarRol = (rol: RolFiltro) => {
    setRolFilter(rol);
    tabla.setPagina(1);
  };

  const [eliminarPersona, { isLoading: isDeletingPersona }] = useEliminarPersonaMutation();

  // Modal unificado: registrar o editar persona y su cuenta (1 solo formulario)
  const [isUnifiedModalOpen, setIsUnifiedModalOpen] = useState(false);
  const [editingPersona, setEditingPersona] = useState<Persona | null>(null);
  const [deletingPersona, setDeletingPersona] = useState<Persona | null>(null);
  const [cuentaContrasena, setCuentaContrasena] = useState<CuentaContrasena | null>(null);

  const abrirFormulario = (persona?: Persona) => {
    setEditingPersona(persona || null);
    setIsUnifiedModalOpen(true);
  };

  const handleConfirmDeletePersona = async (id: number) => {
    await eliminarPersona(id).unwrap();
    notify.success("Persona eliminada del padrón satisfactoriamente.");
  };

  return (
    <div className="space-y-6">

      {/* Cabecera Principal y Barra de Búsqueda */}
      <div className="bg-white p-5 rounded-tile border border-linea/80 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#562599] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                <UserCog className="w-4 h-4" />
              </div>
              <h2 className="text-xl font-black text-carbon tracking-tight">
                Cuentas de Acceso
              </h2>
            </div>
            <p className="text-xs text-olivo mt-1">
              Padrón de personas y sus cuentas de acceso al sistema.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Input de búsqueda reactivo */}
            <div className="relative w-full sm:w-auto sm:min-w-[280px]">
              <Search className="w-4 h-4 text-olivo/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Buscar por nombre, DNI, expediente o usuario..."
                value={searchQuery}
                onChange={(e) => cambiarBusqueda(e.target.value)}
                className="w-full text-xs font-semibold bg-suave/70 border border-linea rounded-field pl-10 pr-4 py-2.5 text-carbon placeholder:text-carbon/40 focus:outline-none focus:border-guinda focus:bg-white transition"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                isLoading={isFetching && !isLoading}
                className="px-3"
                title="Actualizar datos desde el servidor"
              >
                <RefreshCw className="w-4 h-4 text-olivo" />
              </Button>

              {/* Botón único: Registrar Persona y Cuenta */}
              <Button
                variant="primary"
                onClick={() => abrirFormulario()}
                leftIcon={<UserPlus className="w-4 h-4 text-white" />}
                className="bg-[#562599] hover:bg-[#471e7f] text-white font-bold shrink-0 shadow-xs"
              >
                Registrar Persona y Cuenta
              </Button>
            </div>
          </div>
        </div>

        {/* Total del padrón y filtro por rol de la cuenta */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-linea/60">
          <div className="flex items-center gap-2 text-xs font-bold text-carbon">
            <UserCheck className="w-4 h-4 text-guinda" />
            <span>Padrón de Personas</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono leading-none bg-guinda/10 text-guinda">
              {personasFiltradas.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            <div className="flex items-center gap-1 text-[11px] font-bold text-olivo uppercase tracking-wider mr-1 shrink-0">
              <Filter className="w-3.5 h-3.5 text-olivo" />
              <span>Rol:</span>
            </div>

            {ROLES_FILTRO.map((r) => {
              const isSelected = rolFilter === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => cambiarRol(r.id)}
                  className={cn(
                    "px-2.5 py-1.5 rounded-field text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer",
                    isSelected
                      ? "bg-[#562599] text-white shadow-xs"
                      : "bg-suave/80 text-carbon/75 hover:bg-suave hover:text-carbon border border-linea/60"
                  )}
                >
                  <span>{r.label}</span>
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded-full text-[10px] font-mono leading-none",
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-white/90 text-olivo border border-linea/40"
                    )}
                  >
                    {roleCounts[r.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <PersonasTable
        personas={tabla.filasPagina}
        orden={tabla.orden}
        onOrdenar={tabla.ordenarPor}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onEdit={(persona) => abrirFormulario(persona)}
        onDelete={setDeletingPersona}
        onCrearCuenta={(persona) => abrirFormulario(persona)}
        puedeCambiarContrasena={(p) => puedeCambiarContrasena(authUser, p.usuario?.rol)}
        onCambiarContrasena={(p) =>
          p.usuario &&
          setCuentaContrasena({
            id: p.usuario.id,
            identificador: p.usuario.identificador,
            nombre: p.nombre,
          })
        }
        onRetry={() => refetch()}
      />

      {!(isLoading || isError) && (
        <Paginador
          pagina={tabla.pagina}
          totalPaginas={tabla.totalPaginas}
          total={tabla.total}
          desde={tabla.desde}
          hasta={tabla.hasta}
          porPagina={tabla.porPagina}
          onPagina={tabla.setPagina}
          onPorPagina={tabla.setPorPagina}
          etiqueta="personas"
        />
      )}

      {/* Modal Unificado: 1 solo formulario que primero envía persona y luego usuario */}
      <PersonaUsuarioModal
        isOpen={isUnifiedModalOpen}
        onClose={() => {
          setIsUnifiedModalOpen(false);
          setEditingPersona(null);
        }}
        personaToEdit={editingPersona}
        onSuccess={(msg) => notify.success(msg)}
      />

      <CambiarContrasenaModal
        key={cuentaContrasena?.id ?? "ninguna"}
        cuenta={cuentaContrasena}
        onClose={() => setCuentaContrasena(null)}
      />

      {/* Modal Confirmación Eliminar Persona del Padrón */}
      <EliminarPersonaModal
        isOpen={Boolean(deletingPersona)}
        onClose={() => setDeletingPersona(null)}
        persona={deletingPersona}
        onConfirm={handleConfirmDeletePersona}
        isLoading={isDeletingPersona}
      />
    </div>
  );
}

export default CuentasAccesoPage;
