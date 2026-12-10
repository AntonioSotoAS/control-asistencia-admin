import React, { useMemo, useState } from "react";
import { NavLink, useNavigate } from "react-router";
import {
  LayoutDashboard,
  Users,
  Flag,
  UserCog,
  ShieldCheck,
  SlidersHorizontal,
  HelpCircle,
  Scale,
  LogOut,
  X,
} from "lucide-react";
import { cn } from "@/shared/utils/cn";
import { Button, Modal } from "@/components/ui";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { logout } from "@/features/auth/services/authSlice";
import { baseApi } from "@/shared/services/baseApi";
import { useLogoutMutation } from "@/features/auth/services/authApi";
import { useGetJustificacionesQuery } from "@/features/justificaciones";
import { useGetMisPantallasQuery } from "@/features/pantallas/services/pantallasApi";

interface AppSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  name: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
}

const navItems: NavItem[] = [
  { name: "Dashboard", to: "/", icon: LayoutDashboard },
  { name: "Beneficiarios", to: "/beneficiarios", icon: Users },
  { name: "Hitos", to: "/hitos", icon: Flag },
  { name: "Expedientes", to: "/expedientes", icon: Scale },
  { name: "Cuentas de Acceso", to: "/cuentas", icon: UserCog },
  { name: "Roles", to: "/roles", icon: ShieldCheck },
  { name: "Pantallas", to: "/pantallas", icon: SlidersHorizontal },
  { name: "FAQs", to: "/faqs", icon: HelpCircle },
];

export function AppSidebar({ isOpen, onClose }: AppSidebarProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const authUser = useAppSelector((state) => state.auth.user);
  const sesionId = authUser?.id ?? authUser?.identificador ?? "";

  // La clave es el usuario: el caché del admin no se reutiliza con otro perfil.
  const { data: misPantallas } = useGetMisPantallasQuery(sesionId, {
    skip: !authUser || sesionId === "",
  });

  // Lista de códigos permitidos para el usuario
  const codigosPermitidos = useMemo(() => {
    if (Array.isArray(misPantallas)) {
      return misPantallas.map((p) => p.codigo?.toLowerCase());
    }
    if (authUser?.pantallas && Array.isArray(authUser.pantallas) && authUser.pantallas.length > 0) {
      return authUser.pantallas.map((c) => c.toLowerCase());
    }
    return null;
  }, [misPantallas, authUser?.pantallas]);

  // Filtrado reactivo de ítems de menú según permisos de pantalla
  const itemsVisibles = useMemo(() => {
    if (codigosPermitidos === null) return [];

    return navItems.filter((item) => {
      const codigo = (item.to === "/" ? "dashboard" : item.to.replace(/^\//, "")).toLowerCase();

      if (codigo === "usuarios" || codigo === "cuentas") {
        return (
          codigosPermitidos.includes("usuarios") ||
          codigosPermitidos.includes("cuentas") ||
          codigosPermitidos.includes("cuentas-acceso") ||
          codigosPermitidos.includes("cuentas_acceso") ||
          codigosPermitidos.includes("personas")
        );
      }
      if (codigo === "expedientes" || codigo === "actos-procesales") {
        return (
          codigosPermitidos.includes("expedientes") ||
          codigosPermitidos.includes("expediente") ||
          codigosPermitidos.includes("actos-procesales") ||
          codigosPermitidos.includes("actos_procesales") ||
          codigosPermitidos.includes("actosprocesales")
        );
      }
      return codigosPermitidos.includes(codigo);
    });
  }, [codigosPermitidos]);

  // Comparte caché con el dashboard; no se vuelve a pedir al volver a la pestaña.
  const { data: justificaciones } = useGetJustificacionesQuery(undefined, {
    skip: !authUser,
    refetchOnFocus: false,
    refetchOnMountOrArgChange: 5 * 60,
  });

  const pendingJustificaciones = justificaciones?.filter(
    (j) => (j.estado || "PENDIENTE").toUpperCase() === "PENDIENTE"
  ).length;

  const [logoutMutation, { isLoading: cerrandoSesion }] = useLogoutMutation();
  const [confirmarSalida, setConfirmarSalida] = useState(false);

  const handleLogout = async () => {
    try {
      await logoutMutation().unwrap();
    } catch {
      // Proceder con el cierre local incluso si la red no responde
    }
    dispatch(logout());
    dispatch(baseApi.util.resetApiState());
    // replace: la pantalla actual sale del historial; "Atrás" no vuelve al panel.
    navigate("/login", { replace: true });
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex h-dvh w-72 shrink-0 flex-col overflow-hidden border-r border-linea/80 bg-white transition-transform duration-300 ease-in-out lg:static lg:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Brand Header */}
        <div className="h-20 shrink-0 px-6 flex items-center justify-between border-b border-linea/70 bg-[#faf9f6]">
          <div className="flex items-center gap-3">
            <img
              src="/logo/sigma-lOGO-192.png"
              alt="SIGMA-T"
              className="w-10 h-10 rounded-tile object-contain bg-white p-0.5 shadow-xs border border-linea/60"
            />
            <div className="flex flex-col">
              <span className="font-extrabold text-lg text-carbon tracking-tight leading-tight">
                SIGMA-T
              </span>
              <span className="text-[11px] font-semibold text-olivo uppercase tracking-wider">
                Panel Administrativo
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-olivo hover:text-carbon hover:bg-suave lg:hidden"
            aria-label="Cerrar menú"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation list */}
        <div className="min-h-0 flex-1 overflow-y-auto py-6 px-4 space-y-1">
          <div className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-olivo/70">
            Módulos Principales
          </div>
          {itemsVisibles.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => {
                  if (window.innerWidth < 1024) onClose();
                }}
                className={({ isActive }) =>
                  cn(
                    "flex items-center justify-between px-3.5 py-2.5 rounded-field text-sm font-semibold transition-all duration-150 group",
                    isActive
                      ? "bg-guinda text-white shadow-sm"
                      : "text-carbon hover:bg-suave hover:text-guinda"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-3">
                      <Icon
                        className={cn(
                          "w-5 h-5 transition-colors",
                          isActive
                            ? "text-white"
                            : "text-olivo group-hover:text-guinda"
                        )}
                      />
                      <span>{item.name}</span>
                    </div>
                    {(() => {
                      const badgeValue =
                        item.to === "/beneficiarios"
                          ? pendingJustificaciones && pendingJustificaciones > 0
                            ? pendingJustificaciones
                            : undefined
                          : item.badge;

                      if (!badgeValue) return null;

                      return (
                        <span
                          className={cn(
                            "text-[11px] font-bold px-2 py-0.5 rounded-full transition-colors",
                            isActive
                              ? "bg-white text-guinda"
                              : "bg-amber-100 text-amber-800"
                          )}
                        >
                          {badgeValue}
                        </span>
                      );
                    })()}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>

        {/* User Profile & Logout footer */}
        <div className="shrink-0 border-t border-linea/70 bg-[#fdfdfc] p-4">
          <div className="flex items-center justify-between p-3 rounded-tile bg-suave/60 border border-linea/60">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-olivo/20 text-olivo flex items-center justify-center font-bold text-sm shrink-0">
                {authUser?.nombre ? authUser.nombre.charAt(0).toUpperCase() : "A"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-carbon truncate leading-tight">
                  {authUser?.nombre || "Administrador"}
                </p>
                <p className="text-[11px] text-olivo truncate">
                  {authUser?.rol || "Super Admin"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmarSalida(true)}
              className="p-1.5 rounded-lg text-olivo hover:text-red-700 hover:bg-red-50 transition"
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      <Modal
        isOpen={confirmarSalida}
        onClose={() => !cerrandoSesion && setConfirmarSalida(false)}
        title="¿Cerrar sesión?"
        description="Saldrá del panel y tendrá que volver a ingresar su usuario y contraseña."
        maxWidth="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmarSalida(false)} disabled={cerrandoSesion}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              onClick={handleLogout}
              isLoading={cerrandoSesion}
              leftIcon={<LogOut className="w-4 h-4" />}
            >
              Cerrar sesión
            </Button>
          </div>
        }
      >
        <p className="text-sm text-carbon">
          Los cambios ya guardados se conservan. Lo que esté sin guardar en formularios abiertos se perderá.
        </p>
      </Modal>
    </>
  );
}
