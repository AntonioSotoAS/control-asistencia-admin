import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { baseApi } from "@/shared/services/baseApi";
import { authSlice } from "@/features/auth/services/authSlice";
import { activarCachePersistente } from "@/shared/services/cachePersistente";
import { CACHE_DASHBOARD } from "@/features/dashboard/utils/cacheDashboard";

export const store = configureStore({
  reducer: {
    [baseApi.reducerPath]: baseApi.reducer,
    auth: authSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(baseApi.middleware),
});

// Habilita refetchOnFocus / refetchOnReconnect de RTK Query.
setupListeners(store.dispatch);

// Las consultas del dashboard sobreviven a una recarga de página (ver cachePersistente.ts).
activarCachePersistente(store, {
  clave: "sigmat-cache-dashboard",
  maxEdadMs: CACHE_DASHBOARD.maxEdadPersistidaMs,
  persistir: CACHE_DASHBOARD.persistir,
  usuarioActual: () => {
    const { token, user } = store.getState().auth;
    return token ? String(user?.id ?? user?.identificador ?? "sesion") : null;
  },
});

export type RootState = ReturnType<typeof store.getState>;

export type AppDispatch = typeof store.dispatch;
