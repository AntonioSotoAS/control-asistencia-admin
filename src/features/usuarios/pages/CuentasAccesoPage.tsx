import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router";
import { useAppSelector } from "@/app/hooks";
import { esSuperadmin } from "@/features/auth/puedeGestionar";
import { UsuariosTable } from "../components/UsuariosTable";
import { UsuarioModal } from "../components/UsuarioModal";
import { EliminarUsuarioModal } from "../components/EliminarUsuarioModal";
import { PersonasTable } from "@/features/personas/components/PersonasTable";
import { EliminarPersonaModal } from "@/features/personas/components/EliminarPersonaModal";
import { PersonaUsuarioModal } from "@/features/personas/components/PersonaUsuarioModal";
import { Button } from "@/components/ui";
import {
  UserCog,
  UserCheck,
  UserPlus,
  Search,
  RefreshCw,
  Filter,
} from "lucide-react";
import { cn } from "@/shared/utils/cn";
import { useDebounce } from "@/shared/hooks/useDebounce";
import {
  useGetUsuariosQuery,
  useCrearUsuarioMutation,
  useActualizarUsuarioMutation,
  useEliminarUsuarioMutation,
  useGestionBeneficiariosMutation,
} from "../services/usuariosApi";
import {
  useGetPersonasQuery,
  useEliminarPersonaMutation,
} from "@/features/personas/services/personasApi";
import type {
  Usuario,
  CrearUsuarioPayload,
  ActualizarUsuarioPayload,
} from "../types/usuario.types";
import type { Persona } from "@/features/personas/types/persona.types";
import { notify, mensajeDeError } from "@/shared/notify";

interface CuentasAccesoPageProps {
  defaultTab?: "cuentas" | "personas";
}

export function CuentasAccesoPage({ defaultTab = "cuentas" }: CuentasAccesoPageProps) {
  const authUser = useAppSelector((state) => state.auth.user);
  const puedeOtorgarPrivilegio = esSuperadmin(authUser);
  const [searchParams, setSearchParams] = useSearchParams();
  const paramTab = searchParams.get("tab") as "cuentas" | "personas" | null;

  const [activeTab, setActiveTab] = useState<"cuentas" | "personas">(
    paramTab === "personas" ? "personas" : defaultTab
  );

  useEffect(() => {
    if (paramTab === "personas" || paramTab === "cuentas") {
      setActiveTab(paramTab);
    }
  }, [paramTab]);

  const handleTabChange = (tab: "cuentas" | "personas") => {
    setActiveTab(tab);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", tab);
      return next;
    });
  };

  const [searchQuery, setSearchQuery] = useState("");
  const [rolFilter, setRolFilter] = useState<string>("TODOS");
  const debouncedQuery = useDebounce(searchQuery, 400);

  // Notificaciones Toast
  const showNotification = (msg: string) => {
    notify.success(msg);
  };

  const queryArg = {
    q: debouncedQuery || undefined,
    rol: rolFilter !== "TODOS" ? rolFilter : undefined,
  };

  // Consultas RTK Query
  const {
    data: usuarios = [],
    isLoading: isLoadingUsuarios,
    isFetching: isFetchingUsuarios,
    isError: isErrorUsuarios,
    error: errorUsuarios,
    refetch: refetchUsuarios,
  } = useGetUsuariosQuery(queryArg, { skip: activeTab !== "cuentas" });

  const {
    data: personas = [],
    isLoading: isLoadingPersonas,
    isFetching: isFetchingPersonas,
    isError: isErrorPersonas,
    error: errorPersonas,
    refetch: refetchPersonas,
  } = useGetPersonasQuery(queryArg, { skip: activeTab !== "personas" });

  // Conteo de usuarios por rol para las insignias
  const roleCounts = useMemo(() => {
    const counts: Record<string, number> = {
      TODOS: usuarios.length,
      beneficiario: 0,
      asistente: 0,
      admin: 0,
      juez: 0,
    };
    usuarios.forEach((u) => {
      const r = String(u.rol || "").toLowerCase();
      if (r === "beneficiario") counts.beneficiario++;
      else if (r === "asistente") counts.asistente++;
      else if (r === "admin" || r === "administrador" || r === "superadmin") counts.admin++;
      else if (r === "juez") counts.juez++;
    });
    return counts;
  }, [usuarios]);

  // Filtrado reactivo en cliente para respuesta instantánea
  const usuariosFiltrados = useMemo(() => {
    if (!rolFilter || rolFilter === "TODOS") return usuarios;
    const target = rolFilter.toLowerCase();
    return usuarios.filter((u) => {
      const r = String(u.rol || (u as any).role || "").toLowerCase();
      if (target === "admin") {
        return r === "admin" || r === "administrador" || r === "superadmin";
      }
      return r === target || r.includes(target);
    });
  }, [usuarios, rolFilter]);

  const personasFiltradas = useMemo(() => {
    if (!rolFilter || rolFilter === "TODOS") return personas;
    const target = rolFilter.toLowerCase();
    return personas.filter((p) => {
      const r = String(p.usuario?.rol || "").toLowerCase();
      if (target === "admin") {
        return r === "admin" || r === "administrador" || r === "superadmin";
      }
      return r === target || r.includes(target);
    });
  }, [personas, rolFilter]);

  // Mutations Usuarios
  const [crearUsuario, { isLoading: isCreatingUsuario }] = useCrearUsuarioMutation();
  const [actualizarUsuario, { isLoading: isUpdatingUsuario }] = useActualizarUsuarioMutation();
  const [eliminarUsuario, { isLoading: isDeletingUsuario }] = useEliminarUsuarioMutation();
  const [gestionBeneficiarios, { isLoading: guardandoPrivilegio }] =
    useGestionBeneficiariosMutation();
  const [privilegioEnCurso, setPrivilegioEnCurso] = useState<number | null>(null);

  // Mutations Personas
  const [eliminarPersona, { isLoading: isDeletingPersona }] = useEliminarPersonaMutation();

  // Modal Unificado: Registrar Persona y Cuenta (1 solo formulario)
  const [isUnifiedModalOpen, setIsUnifiedModalOpen] = useState(false);
  const [editingPersona, setEditingPersona] = useState<Persona | null>(null);
  const [deletingPersona, setDeletingPersona] = useState<Persona | null>(null);

  // Modal para Editar Usuario existente
  const [isUsuarioModalOpen, setIsUsuarioModalOpen] = useState(false);
  const [editingUsuario, setEditingUsuario] = useState<Usuario | null>(null);
  const [deletingUsuario, setDeletingUsuario] = useState<Usuario | null>(null);

  // Abrir modal unificado para nuevo registro
  const handleOpenRegistrar = (persona?: Persona) => {
    setEditingPersona(persona || null);
    setIsUnifiedModalOpen(true);
  };

  // Editar usuario
  const handleEditUsuario = (u: Usuario) => {
    setEditingUsuario(u);
    setIsUsuarioModalOpen(true);
  };

  const handleDeleteUsuario = (u: Usuario) => {
    setDeletingUsuario(u);
  };

  const handleToggleGestion = async (usuario: Usuario, gestiona: boolean) => {
    setPrivilegioEnCurso(usuario.id);
    try {
      await gestionBeneficiarios({ id: usuario.id, gestiona }).unwrap();
      showNotification(
        gestiona
          ? "El asistente ya puede editar datos y eliminar sesiones de los beneficiarios."
          : "Se quitó el privilegio de gestión de beneficiarios.",
      );
    } catch (err: unknown) {
      notify.error(mensajeDeError(err, "No se pudo cambiar el privilegio."));
    } finally {
      setPrivilegioEnCurso(null);
    }
  };

  const handleSaveUsuarioCreate = async (payload: CrearUsuarioPayload) => {
    await crearUsuario(payload).unwrap();
    showNotification("Cuenta de acceso creada exitosamente.");
  };

  const handleSaveUsuarioUpdate = async (payload: ActualizarUsuarioPayload) => {
    await actualizarUsuario(payload).unwrap();
    showNotification("Cuenta de usuario actualizada correctamente.");
  };

  const handleConfirmDeleteUsuario = async (id: number) => {
    await eliminarUsuario(id).unwrap();
    showNotification("Cuenta de acceso eliminada satisfactoriamente.");
  };

  // Editar persona
  const handleEditPersona = (p: Persona) => {
    setEditingPersona(p);
    setIsUnifiedModalOpen(true);
  };

  const handleDeletePersona = (p: Persona) => {
    setDeletingPersona(p);
  };

  const handleConfirmDeletePersona = async (id: number) => {
    await eliminarPersona(id).unwrap();
    showNotification("Persona eliminada del padrón satisfactoriamente.");
  };

  const handleRefresh = () => {
    if (activeTab === "cuentas") {
      refetchUsuarios();
    } else {
      refetchPersonas();
    }
  };

  const isRefreshing =
    activeTab === "cuentas"
      ? isFetchingUsuarios && !isLoadingUsuarios
      : isFetchingPersonas && !isLoadingPersonas;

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
              Gestión unificada de usuarios, credenciales y padrón civil sincronizado con el backend central.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Input de búsqueda reactivo */}
            <div className="relative w-full sm:w-auto sm:min-w-[280px]">
              <Search className="w-4 h-4 text-olivo/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder={
                  activeTab === "cuentas"
                    ? "Buscar por usuario, nombre o DNI..."
                    : "Buscar por nombre, DNI o expediente..."
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs font-semibold bg-suave/70 border border-linea rounded-field pl-10 pr-4 py-2.5 text-carbon placeholder:text-carbon/40 focus:outline-none focus:border-guinda focus:bg-white transition"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                isLoading={isRefreshing}
                className="px-3"
                title="Actualizar datos desde el servidor"
              >
                <RefreshCw className="w-4 h-4 text-olivo" />
              </Button>

              {/* Botón único: Registrar Persona y Cuenta */}
              <Button
                variant="primary"
                onClick={() => handleOpenRegistrar()}
                leftIcon={<UserPlus className="w-4 h-4 text-white" />}
                className="bg-[#562599] hover:bg-[#471e7f] text-white font-bold shrink-0 shadow-xs"
              >
                Registrar Persona y Cuenta
              </Button>
            </div>
          </div>
        </div>

        {/* Pestañas Segmentadas y Filtro por Rol del Sistema */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-linea/60">
          {/* Pestañas: Cuentas vs Personas */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleTabChange("cuentas")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2 rounded-field text-xs font-bold transition-all cursor-pointer",
                activeTab === "cuentas"
                  ? "bg-[#562599] text-white shadow-xs"
                  : "bg-suave/70 text-carbon/70 hover:text-carbon hover:bg-suave border border-linea/60"
              )}
            >
              <UserCog className="w-4 h-4" />
              <span>Cuentas de Usuario</span>
              <span
                className={cn(
                  "px-1.5 py-0.5 rounded-full text-[10px] font-mono leading-none",
                  activeTab === "cuentas"
                    ? "bg-white/20 text-white"
                    : "bg-white text-olivo border border-linea/50"
                )}
              >
                {usuariosFiltrados.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange("personas")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2 rounded-field text-xs font-bold transition-all cursor-pointer",
                activeTab === "personas"
                  ? "bg-[#562599] text-white shadow-xs"
                  : "bg-suave/70 text-carbon/70 hover:text-carbon hover:bg-suave border border-linea/60"
              )}
            >
              <UserCheck className="w-4 h-4" />
              <span>Padrón de Personas</span>
              <span
                className={cn(
                  "px-1.5 py-0.5 rounded-full text-[10px] font-mono leading-none",
                  activeTab === "personas"
                    ? "bg-white/20 text-white"
                    : "bg-white text-olivo border border-linea/50"
                )}
              >
                {personasFiltradas.length}
              </span>
            </button>
          </div>

          {/* Filtro por Rol del Sistema (Beneficiario, Asistente, Admin, etc.) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            <div className="flex items-center gap-1 text-[11px] font-bold text-olivo uppercase tracking-wider mr-1 shrink-0">
              <Filter className="w-3.5 h-3.5 text-olivo" />
              <span>Rol:</span>
            </div>

            {[
              { id: "TODOS", label: "Todos", count: usuarios.length },
              { id: "beneficiario", label: "Beneficiario", count: roleCounts.beneficiario },
              { id: "asistente", label: "Asistente", count: roleCounts.asistente },
              { id: "admin", label: "Admin", count: roleCounts.admin },
              { id: "juez", label: "Juez", count: roleCounts.juez },
            ].map((r) => {
              const isSelected = rolFilter === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRolFilter(r.id)}
                  className={cn(
                    "px-2.5 py-1.5 rounded-field text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer",
                    isSelected
                      ? "bg-[#562599] text-white shadow-xs"
                      : "bg-suave/80 text-carbon/75 hover:bg-suave hover:text-carbon border border-linea/60"
                  )}
                >
                  <span>{r.label}</span>
                  {activeTab === "cuentas" && (
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded-full text-[10px] font-mono leading-none",
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-white/90 text-olivo border border-linea/40"
                      )}
                    >
                      {r.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Contenido de la Pestaña Activa */}
      {activeTab === "cuentas" ? (
        <UsuariosTable
          usuarios={usuariosFiltrados}
          isLoading={isLoadingUsuarios}
          isError={isErrorUsuarios}
          error={errorUsuarios}
          onEdit={handleEditUsuario}
          onDelete={handleDeleteUsuario}
          onRetry={() => refetchUsuarios()}
          puedeOtorgarPrivilegio={puedeOtorgarPrivilegio}
          privilegioEnCurso={guardandoPrivilegio ? privilegioEnCurso : null}
          onToggleGestion={handleToggleGestion}
        />
      ) : (
        <PersonasTable
          personas={personasFiltradas}
          isLoading={isLoadingPersonas}
          isError={isErrorPersonas}
          error={errorPersonas}
          onEdit={handleEditPersona}
          onDelete={handleDeletePersona}
          onCrearCuenta={(persona) => handleOpenRegistrar(persona)}
          onRetry={() => refetchPersonas()}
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
        onSuccess={(msg) => {
          showNotification(msg);
        }}
      />

      {/* Modal para Editar Cuenta de Usuario (credenciales, rol, estado) */}
      <UsuarioModal
        isOpen={isUsuarioModalOpen}
        onClose={() => {
          setIsUsuarioModalOpen(false);
          setEditingUsuario(null);
        }}
        usuarioToEdit={editingUsuario}
        onSaveCreate={handleSaveUsuarioCreate}
        onSaveUpdate={handleSaveUsuarioUpdate}
        isLoading={isCreatingUsuario || isUpdatingUsuario}
      />

      {/* Modal Confirmación Eliminar Persona del Padrón */}
      <EliminarPersonaModal
        isOpen={Boolean(deletingPersona)}
        onClose={() => setDeletingPersona(null)}
        persona={deletingPersona}
        onConfirm={handleConfirmDeletePersona}
        isLoading={isDeletingPersona}
      />

      {/* Modal Confirmación Eliminar Cuenta de Usuario */}
      <EliminarUsuarioModal
        isOpen={Boolean(deletingUsuario)}
        onClose={() => setDeletingUsuario(null)}
        usuario={deletingUsuario}
        onConfirm={handleConfirmDeleteUsuario}
        isLoading={isDeletingUsuario}
      />
    </div>
  );
}

export default CuentasAccesoPage;
