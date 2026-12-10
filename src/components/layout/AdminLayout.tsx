import { useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";
import { useAppSelector } from "@/app/hooks";
import { codigosPantallas, pantallaPrincipal, rutaPermitida } from "@/features/auth/rutasAcceso";

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const token = useAppSelector((state) => state.auth.token);
  const user = useAppSelector((state) => state.auth.user);

  // Sin sesión no se pinta nada del panel: se reemplaza la entrada del historial
  // por /login, así "Atrás" o "Adelante" nunca muestran una pantalla protegida.
  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Pantalla no asignada al usuario: se le envía a su pantalla principal.
  const codigos = codigosPantallas(user);
  if (user && codigos.length > 0 && !rutaPermitida(location.pathname, codigos)) {
    const destino = pantallaPrincipal(codigos);
    if (destino && destino !== location.pathname) {
      return <Navigate to={destino} replace />;
    }
  }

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
