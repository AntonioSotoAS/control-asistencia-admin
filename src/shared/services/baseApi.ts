import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { logout } from "@/features/auth/services/authSlice";
import { REHIDRATAR_CACHE } from "./cachePersistente";

const rawEnvUrl = (import.meta.env.VITE_API_URL as string)?.trim() || "";
let apiBase = rawEnvUrl;
if (apiBase) {
  if (!apiBase.startsWith("http://") && !apiBase.startsWith("https://")) {
    apiBase = `http://${apiBase}`;
  }
  apiBase = apiBase.replace(/\/+$/, "");
  if (!apiBase.endsWith("/api")) {
    apiBase = `${apiBase}/api`;
  }
} else {
  apiBase = "https://sitrad.cortedelsanta.com/api";
}

/** URL base de la API (termina en /api). Úsala también en llamadas fuera de RTK Query. */
export const API_BASE_URL = apiBase;

const rawBaseQuery = fetchBaseQuery({
  baseUrl: apiBase,
  prepareHeaders: (headers) => {
    headers.set("Accept", "application/json");
    const token = sessionStorage.getItem("token");

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    return headers;
  },
});

const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);

  if (result.error && (result.error.status === 401 || result.error.status === 419)) {
    const url = typeof args === "string" ? args : args.url;
    // No interceptar peticiones de login que fallan por credenciales incorrectas ni health check público
    if (!url.includes("/login") && !url.includes("/health")) {
      // 1. Despachar logout en Redux y limpiar credenciales
      api.dispatch(logout());
      api.dispatch({ type: "api/resetApiState" });

      // 2. Guardar mensaje para mostrarlo en la pantalla de inicio de sesión
      if (typeof window !== "undefined") {
        sessionStorage.setItem(
          "session_expired_msg",
          "Tu sesión ha expirado o no tienes un token válido. Por favor inicia sesión nuevamente."
        );

        // 3. Redirigir inmediatamente a la pantalla de login si no estamos en ella
        if (window.location.pathname !== "/login") {
          window.location.replace("/login");
        }
      }
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Persona", "Hito", "Sesion", "Usuario", "Rol", "Justificacion", "Pantalla", "Faq", "Satisfaccion", "ActoProcesal"],
  // Los datos sin usar se liberan al minuto (antes se acumulaban 5 min por
  // cada combinación de filtros/búsqueda). Al volver a una pantalla, si el
  // dato tiene más de 30 s se pide de nuevo; también al volver a la pestaña
  // o al recuperar la conexión (requiere setupListeners en store.ts).
  keepUnusedDataFor: 60,
  refetchOnFocus: true,
  refetchOnReconnect: true,
  refetchOnMountOrArgChange: 30,
  // Restaura las consultas guardadas por cachePersistente.ts al recargar la página.
  extractRehydrationInfo(action) {
    if ((action as { type?: string }).type === REHIDRATAR_CACHE) {
      return (action as unknown as { payload: never }).payload;
    }
    return undefined;
  },
  endpoints: () => ({}),
});
