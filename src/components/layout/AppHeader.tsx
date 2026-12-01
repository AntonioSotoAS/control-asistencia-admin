import { useEffect } from "react";
import { useLocation } from "react-router";
import { Menu, Download } from "lucide-react";
import { Badge } from "@/components/ui";
import { useAppSelector, useAppDispatch } from "@/app/hooks";
import { setUser } from "@/features/auth/services/authSlice";
import {
  useGetPerfilQuery,
} from "@/features/auth/services/authApi";
import { usePWAInstall } from "@/shared/pwa";

interface AppHeaderProps {
  onToggleSidebar: () => void;
}

const routeTitles: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "Panel de Control",
    subtitle: "Resumen operativo en tiempo real",
  },
  "/beneficiarios": {
    title: "Gestión de Beneficiarios",
    subtitle: "Padrón, hitos, asistencias y justificaciones",
  },
  "/hitos": {
    title: "Hitos y Eventos",
    subtitle: "Configuración de sesiones y puntos de control",
  },
  "/asistencias": {
    title: "Control de Asistencias",
    subtitle: "Marcaciones biométricas, código QR y manuales",
  },
  "/justificaciones": {
    title: "Bandeja de Justificaciones",
    subtitle: "Revisión de solicitudes médicas y permisos",
  },
  "/expedientes": {
    title: "Expedientes",
    subtitle: "Consulta de expedientes judiciales y registro unificado de partes",
  },
  "/actos-procesales": {
    title: "Expedientes",
    subtitle: "Consulta de expedientes judiciales y registro unificado de partes",
  },
  "/reportes": {
    title: "Métricas y Reportes",
    subtitle: "Exportación consolidada e indicadores clave",
  },
  "/usuarios": {
    title: "Cuentas de Acceso",
    subtitle: "Gestión unificada de usuarios, credenciales y padrón de personas",
  },
  "/cuentas": {
    title: "Cuentas de Acceso",
    subtitle: "Gestión unificada de usuarios, credenciales y padrón de personas",
  },
  "/personas": {
    title: "Cuentas de Acceso",
    subtitle: "Gestión unificada de usuarios, credenciales y padrón de personas",
  },
  "/roles": {
    title: "Catálogo de Roles y Permisos",
    subtitle: "Administración de perfiles de acceso para usuarios",
  },
  "/pantallas": {
    title: "Catálogo de Pantallas y Permisos por Rol",
    subtitle: "Gestión de módulos visibles y control de acceso por rol",
  },
  "/faqs": {
    title: "Preguntas Frecuentes (FAQs)",
    subtitle: "Gestión del catálogo de preguntas y respuestas del asistente virtual",
  },
};

export function AppHeader({ onToggleSidebar }: AppHeaderProps) {
  const location = useLocation();

  const currentRoute = routeTitles[location.pathname] || {
    title: "SIGMA-T",
    subtitle: "Sistema Integrado de Gestión y Monitoreo",
  };
  const authUser = useAppSelector((state) => state.auth.user);
  const { isInstallable, promptInstall } = usePWAInstall();

  const dispatch = useAppDispatch();
  const { data: perfilData } = useGetPerfilQuery(undefined, {
    skip: !authUser,
  });

  // Sincronizar automáticamente las pantallas permitidas del perfil del usuario
  useEffect(() => {
    if (perfilData && authUser) {
      const pantallasFromPerfil =
        perfilData.pantallas ||
        perfilData.usuario?.pantallas;

      const rolServidor = String(
        (perfilData as { rol?: string }).rol || perfilData.usuario?.rol || "",
      )
        .toLowerCase()
        .trim();
      const rolLocal = String(authUser.rol || "").toLowerCase().trim();
      const pantallasDistintas = Boolean(
        pantallasFromPerfil &&
          Array.isArray(pantallasFromPerfil) &&
          (!authUser.pantallas || authUser.pantallas.length !== pantallasFromPerfil.length),
      );
      const rolDistinto = Boolean(rolServidor) && rolServidor !== rolLocal;

      if (pantallasDistintas || rolDistinto) {
        dispatch(
          setUser({
            ...authUser,
            ...(rolDistinto ? { rol: rolServidor } : {}),
            ...(pantallasDistintas ? { pantallas: pantallasFromPerfil } : {}),
          })
        );
      }
    }
  }, [perfilData, authUser, dispatch]);

  const displayName = perfilData?.nombre || authUser?.nombre || "Administrador";

  const formattedDate = new Intl.DateTimeFormat("es-PE", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date());

  return (
    <header className="h-20 shrink-0 bg-white border-b border-linea/80 px-4 sm:px-6 flex items-center justify-between">
      <div className="flex items-center gap-2 sm:gap-4 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-2 rounded-field text-carbon hover:bg-suave lg:hidden shrink-0"
          aria-label="Abrir menú"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <h1 className="text-base sm:text-xl font-extrabold text-carbon tracking-tight leading-tight truncate">
            {currentRoute.title}
          </h1>
          <p className="text-xs text-olivo hidden sm:block">
            {currentRoute.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 md:gap-5">
        {/* Botón Instalar PWA */}
        {isInstallable && (
          <button
            type="button"
            onClick={promptInstall}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-guinda text-white text-xs font-bold hover:bg-guinda/90 shadow-sm transition animate-in fade-in"
            title="Instalar Sistema de Asistencias en tu dispositivo"
          >
            <Download className="w-3.5 h-3.5 text-white" />
            <span className="hidden md:inline">Instalar App</span>
          </button>
        )}

        {/* Date Pill */}
        <Badge variant="olivo" className="hidden lg:inline-flex capitalize">
          {formattedDate}
        </Badge>

        {/* User initials */}
        <div className="flex items-center gap-2 pl-2 border-l border-linea/80">
          <div
            className="w-9 h-9 rounded-full bg-guinda text-white flex items-center justify-center font-bold text-xs shadow-xs"
            title={displayName}
          >
            {displayName.charAt(0).toUpperCase()}
          </div>
        </div>
      </div>
    </header>
  );
}
