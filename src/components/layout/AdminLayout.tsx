import { useState, useEffect } from "react";
import { Outlet, useNavigate, useLocation } from "react-router";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";
import { useAppSelector } from "@/app/hooks";

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const token = useAppSelector((state) => state.auth.token);
  const user = useAppSelector((state) => state.auth.user);

  useEffect(() => {
    // If not authenticated, redirect to login
    const savedToken = sessionStorage.getItem("token") || token;
    if (!savedToken) {
      navigate("/login", { replace: true, state: { from: location } });
      return;
    }

    const codigos = (user?.pantallas || []).map((codigo) => String(codigo).toLowerCase());
    if (!user || codigos.length === 0) return;

    const tiene = (...alias: string[]) => alias.some((codigo) => codigos.includes(codigo));
    const path = location.pathname;
    const permitido =
      (path === "/" && tiene("dashboard")) ||
      (path.startsWith("/beneficiarios") && tiene("beneficiarios")) ||
      (path.startsWith("/hitos") && tiene("hitos")) ||
      ((path.startsWith("/expedientes") || path.startsWith("/actos-procesales")) &&
        tiene("expedientes", "expediente", "actos-procesales", "actos_procesales", "actosprocesales")) ||
      ((path.startsWith("/cuentas") || path.startsWith("/usuarios") || path.startsWith("/personas") || path.startsWith("/cuentas-acceso")) &&
        tiene("usuarios", "cuentas", "cuentas-acceso", "cuentas_acceso", "personas")) ||
      (path.startsWith("/roles") && tiene("roles")) ||
      (path.startsWith("/pantallas") && tiene("pantallas")) ||
      (path.startsWith("/faqs") && tiene("faqs")) ||
      (path.startsWith("/asistencias") && tiene("asistencias", "beneficiarios")) ||
      (path.startsWith("/justificaciones") && tiene("justificaciones", "beneficiarios"));

    if (permitido) return;

    const destino = tiene("dashboard") ? "/" : tiene("beneficiarios") ? "/beneficiarios" : "";
    if (destino && destino !== path) {
      navigate(destino, { replace: true });
    }
  }, [token, user, navigate, location]);

  return (
    <div className="flex h-dvh overflow-hidden bg-suave text-carbon">
      <AppSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <AppHeader onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />
        <main className="min-h-0 flex-1 overflow-y-auto p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
