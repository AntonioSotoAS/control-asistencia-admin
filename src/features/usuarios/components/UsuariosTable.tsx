import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Badge,
  Button,
} from "@/components/ui";
import { Edit2, Trash2, Users, AlertCircle, Loader2, KeyRound } from "lucide-react";
import type { Usuario, RolUsuario } from "../types/usuario.types";
import type { OrdenTabla } from "@/shared/hooks/useTablaCliente";
import { EncabezadoOrdenable } from "@/shared/components/TablaControles";

export type ClaveOrdenUsuario = "id" | "identificador" | "persona" | "rol" | "estado" | "creado";

export function tieneRolDefinido(u: Usuario): boolean {
  if (u.esPersonaSinCuenta) return false;
  if (!u.rol) return false;
  const r = String(u.rol).trim().toLowerCase();
  return r !== "" && r !== "sin rol" && r !== "sin_rol" && r !== "sin definir" && r !== "pendiente";
}

interface UsuariosTableProps {
  usuarios: Usuario[];
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  onEdit: (usuario: Usuario) => void;
  onDelete: (usuario: Usuario) => void;
  /** Abre el cambio de contraseña de la cuenta. */
  onCambiarContrasena?: (usuario: Usuario) => void;
  /** Si la cuenta admite el cambio de contraseña por el usuario actual. */
  puedeCambiarContrasena?: (usuario: Usuario) => boolean;
  onAsignarRol?: (usuario: Usuario) => void;
  onRetry?: () => void;
  /** Solo el superadmin ve y cambia este privilegio en los asistentes. */
  puedeOtorgarPrivilegio?: boolean;
  privilegioEnCurso?: number | null;
  onToggleGestion?: (usuario: Usuario, gestiona: boolean) => void;
  /** Orden activo y callback para ordenar por columna (opcional). */
  orden?: OrdenTabla<ClaveOrdenUsuario> | null;
  onOrdenar?: (clave: ClaveOrdenUsuario) => void;
}

export function UsuariosTable({
  usuarios,
  isLoading,
  isError,
  error,
  onEdit,
  onDelete,
  onCambiarContrasena,
  puedeCambiarContrasena = () => true,
  onRetry,
  puedeOtorgarPrivilegio = false,
  orden,
  onOrdenar,
}: UsuariosTableProps) {
  if (isLoading) {
    return (
      <div className="bg-white rounded-tile border border-linea p-16 flex flex-col items-center justify-center gap-3 text-olivo">
        <Loader2 className="w-8 h-8 animate-spin text-guinda" />
        <p className="text-sm font-semibold text-carbon">
          Consultando cuentas de acceso en el servidor...
        </p>
      </div>
    );
  }

  if (isError) {
    const err = error as { status?: number; data?: { message?: string; mensaje?: string } };
    const status = err?.status;
    let errorText = "No se pudieron cargar los usuarios del servidor.";

    if (status === 401) {
      errorText = "Tu sesión ha expirado o no tienes un token válido. Por favor inicia sesión nuevamente.";
    } else if (status === 403) {
      errorText = "Acceso denegado: Solo un administrador tiene permisos para gestionar usuarios.";
    } else if (err?.data?.message || err?.data?.mensaje) {
      errorText = (err.data.message || err.data.mensaje)!;
    }

    return (
      <div className="bg-white rounded-tile border border-rose-200 p-8 text-center space-y-3">
        <AlertCircle className="w-10 h-10 text-rose-600 mx-auto" />
        <h4 className="text-base font-bold text-carbon">Error de Comunicación</h4>
        <p className="text-xs text-rose-700 max-w-md mx-auto">{errorText}</p>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry} className="mt-2">
            Reintentar Consulta
          </Button>
        )}
      </div>
    );
  }

  if (usuarios.length === 0) {
    return (
      <div className="bg-white rounded-tile border border-linea p-16 text-center space-y-2">
        <Users className="w-12 h-12 text-olivo/40 mx-auto mb-2" />
        <h4 className="text-base font-bold text-carbon">
          No se encontraron cuentas de acceso
        </h4>
        <p className="text-xs text-olivo">
          No hay usuarios registrados con los criterios de búsqueda actuales.
        </p>
      </div>
    );
  }

  const getRoleBadge = (rol: RolUsuario) => {
    switch (rol) {
      case "superadmin":
        return <Badge variant="guinda">Superadmin</Badge>;
      case "admin":
        return <Badge variant="guinda">Admin</Badge>;
      case "asistente":
        return <Badge variant="olivo">Asistente</Badge>;
      case "beneficiario":
        return <Badge variant="info">Beneficiario</Badge>;
      case "juez":
        return <Badge variant="warning">Juez</Badge>;
      default:
        return <Badge variant="default">{rol}</Badge>;
    }
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <EncabezadoOrdenable clave="id" orden={orden} onOrdenar={onOrdenar} className="w-14">ID</EncabezadoOrdenable>
          <EncabezadoOrdenable clave="identificador" orden={orden} onOrdenar={onOrdenar}>Identificador / Login</EncabezadoOrdenable>
          <EncabezadoOrdenable clave="persona" orden={orden} onOrdenar={onOrdenar}>Persona Vinculada</EncabezadoOrdenable>
          <EncabezadoOrdenable clave="rol" orden={orden} onOrdenar={onOrdenar}>Rol del Sistema</EncabezadoOrdenable>
          {puedeOtorgarPrivilegio && <TableHead>Gestiona beneficiarios</TableHead>}
          <EncabezadoOrdenable clave="estado" orden={orden} onOrdenar={onOrdenar}>Estado</EncabezadoOrdenable>
          <EncabezadoOrdenable clave="creado" orden={orden} onOrdenar={onOrdenar}>Fecha Creación</EncabezadoOrdenable>
          <TableHead className="text-right">Acciones</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
          {
            usuarios.map((u) => {
              const personaNombre =
                u.persona?.nombres && u.persona?.apellidos
                  ? `${u.persona.nombres} ${u.persona.apellidos}`
                  : u.nombre || "Persona no vinculada";

              return (
                <TableRow key={u.id}>
                  <TableCell className="font-mono text-xs text-olivo">
                    #{u.id}
                  </TableCell>

                  <TableCell>
                    <span className="font-mono font-bold text-carbon bg-suave/80 px-2.5 py-1 rounded-md text-xs border border-linea/60">
                      {u.identificador}
                    </span>
                  </TableCell>

                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-bold text-carbon">{personaNombre}</span>
                      <span className="text-[11px] text-olivo">
                        ID Persona: #{u.persona_id}
                        {u.persona?.dni ? ` • DNI: ${u.persona.dni}` : ""}
                        {u.persona?.expediente ? ` • Exp: ${u.persona.expediente}` : ""}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell>{getRoleBadge(u.rol)}</TableCell>

                  {puedeOtorgarPrivilegio && (
                    <TableCell>
                      {["asistente", "juez", "admin", "superadmin"].includes(
                        String(u.rol).toLowerCase()
                      ) ? (
                        <span className="text-[11px] font-semibold text-olivo">
                          Sí
                        </span>
                      ) : (
                        <span className="text-[11px] text-olivo">—</span>
                      )}
                    </TableCell>
                  )}

                  <TableCell>
                    <Badge variant={u.estado === "activo" ? "success" : "danger"}>
                      {u.estado === "activo" ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>

                  <TableCell>
                    <span className="text-xs text-olivo">
                      {u.created_at
                        ? new Date(u.created_at).toLocaleDateString("es-PE", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })
                        : "—"}
                    </span>
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {onCambiarContrasena && !u.esPersonaSinCuenta && puedeCambiarContrasena(u) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onCambiarContrasena(u)}
                          className="p-1.5 h-8 w-8 text-olivo hover:text-guinda"
                          title="Cambiar contraseña"
                          aria-label="Cambiar contraseña"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEdit(u)}
                        className="p-1.5 h-8 w-8 text-olivo hover:text-guinda"
                        title="Editar cuenta"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDelete(u)}
                        className="p-1.5 h-8 w-8 text-olivo hover:text-red-700"
                        title="Eliminar cuenta"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          }
      </TableBody>
    </Table>
  );
}
