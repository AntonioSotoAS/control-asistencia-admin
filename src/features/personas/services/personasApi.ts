import { baseApi } from "@/shared/services/baseApi";
import { parcharConsultas } from "@/shared/services/cacheListas";
import type {
  Persona,
  CrearPersonaPayload,
  ActualizarPersonaPayload,
  RegistrarPersonaYCuentaPayload,
} from "../types/persona.types";

export const personasApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPersonas: builder.query<Persona[], { q?: string; rol?: string } | string | void>({
      // El padrón completo lo usa el dashboard: se conserva 10 min entre pantallas.
      keepUnusedDataFor: 10 * 60,
      query: (arg) => {
        const params: Record<string, string> = {};
        if (typeof arg === "string" && arg.trim()) {
          params.q = arg.trim();
        } else if (arg && typeof arg === "object") {
          if (arg.q && arg.q.trim()) params.q = arg.q.trim();
          if (arg.rol && arg.rol !== "TODOS" && arg.rol.trim()) params.rol = arg.rol.trim();
        }
        return {
          url: "/personas",
          params: Object.keys(params).length > 0 ? params : undefined,
        };
      },
      transformResponse: (response: unknown): Persona[] => {
        if (Array.isArray(response)) {
          return response as Persona[];
        }
        if (response && typeof response === "object" && "data" in response) {
          const d = (response as { data: unknown }).data;
          if (Array.isArray(d)) {
            return d as Persona[];
          }
        }
        return [];
      },
      providesTags: (result) =>
        result
          ? [
            ...result.map(({ id }) => ({ type: "Persona" as const, id })),
            { type: "Persona", id: "LIST" },
          ]
          : [{ type: "Persona", id: "LIST" }],
    }),

    getPersonaById: builder.query<Persona, number>({
      query: (id) => `/personas/${id}`,
      transformResponse: (response: unknown): Persona => {
        if (response && typeof response === "object" && "data" in response) {
          return (response as { data: Persona }).data;
        }
        return response as Persona;
      },
      providesTags: (_result, _error, id) => [{ type: "Persona", id }],
    }),

    crearPersona: builder.mutation<Persona, CrearPersonaPayload>({
      query: (body) => ({
        url: "/personas",
        method: "POST",
        body,
      }),
      transformResponse: (response: unknown): Persona => {
        if (response && typeof response === "object" && "data" in response) {
          return (response as { data: Persona }).data;
        }
        return response as Persona;
      },
      invalidatesTags: [
        { type: "Persona", id: "LIST" },
        { type: "Persona", id: "BENEFICIARIOS_LIST" },
      ],
    }),

    actualizarPersona: builder.mutation<Persona, ActualizarPersonaPayload>({
      query: ({ id, ...body }) => ({
        url: `/personas/${id}`,
        method: "PUT",
        body,
      }),
      transformResponse: (response: unknown): Persona => {
        if (response && typeof response === "object" && "data" in response) {
          return (response as { data: Persona }).data;
        }
        return response as Persona;
      },
      async onQueryStarted({ id }, { dispatch, getState, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          parcharConsultas(dispatch, getState, "getPersonas", (lista) => {
            const persona = lista.find((item) => item.id === id) as Persona | undefined;
            if (persona) Object.assign(persona, data);
          });
          parcharConsultas(dispatch, getState, "getBeneficiarios", (borrador, args) => {
            const lista = Array.isArray(borrador)
              ? borrador
              : ((borrador as unknown as { items?: typeof borrador }).items ?? []);
            const index = lista.findIndex((item) => item.id === id);
            if (index < 0) return;
            const filtros = (args ?? {}) as { q?: string; seguimiento?: string };
            const q = (filtros.q ?? "").trim().toLowerCase();
            const seguimiento = filtros.seguimiento;
            const texto = `${data.nombre} ${data.dni} ${data.expediente ?? ""}`.toLowerCase();
            const saleDelFiltro =
              (q.length > 0 && !texto.includes(q)) ||
              (Boolean(seguimiento) &&
                seguimiento !== "TODOS" &&
                data.seguimiento !== seguimiento);
            if (saleDelFiltro) {
              lista.splice(index, 1);
              return;
            }
            Object.assign(lista[index], {
              nombre: data.nombre,
              dni: data.dni,
              email: data.email,
              telefono: data.telefono,
              expediente: data.expediente,
              juzgado: data.juzgado,
              seguimiento: data.seguimiento,
            });
          });
        } catch {
          // Si el servidor rechaza el cambio, las listas siguen como estaban.
        }
      },
    }),

    registrarPersonaYCuenta: builder.mutation<
      { persona: Persona; usuario?: unknown },
      RegistrarPersonaYCuentaPayload
    >({
      query: (body) => ({
        url: "/registros",
        method: "POST",
        body,
      }),
      transformResponse: (response: unknown): { persona: Persona; usuario?: unknown } => {
        if (response && typeof response === "object" && "data" in response) {
          return (response as { data: { persona: Persona; usuario?: unknown } }).data;
        }
        return response as { persona: Persona; usuario?: unknown };
      },
      invalidatesTags: [
        { type: "Persona", id: "LIST" },
        { type: "Persona", id: "BENEFICIARIOS_LIST" },
        { type: "Usuario", id: "LIST" },
      ],
    }),

    eliminarPersona: builder.mutation<{ message?: string }, number>({
      query: (id) => ({
        url: `/personas/${id}`,
        method: "DELETE",
      }),
      // Eliminar persona también afecta su usuario y sesiones según el backend
      invalidatesTags: [
        { type: "Persona", id: "LIST" },
        { type: "Persona", id: "BENEFICIARIOS_LIST" },
        { type: "Usuario", id: "LIST" },
        { type: "Sesion", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetPersonasQuery,
  useGetPersonaByIdQuery,
  useCrearPersonaMutation,
  useActualizarPersonaMutation,
  useEliminarPersonaMutation,
  useRegistrarPersonaYCuentaMutation,
} = personasApi;
