import { baseApi } from "@/shared/services/baseApi";
import { parcharConsultas } from "@/shared/services/cacheListas";
import type {
  Usuario,
  CrearUsuarioPayload,
  ActualizarUsuarioPayload,
} from "../types/usuario.types";

export const usuariosApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUsuarios: builder.query<Usuario[], { q?: string; rol?: string } | string | void>({
      query: (arg) => {
        const params: Record<string, string> = {};
        if (typeof arg === "string" && arg.trim()) {
          params.q = arg.trim();
        } else if (arg && typeof arg === "object") {
          if (arg.q && arg.q.trim()) params.q = arg.q.trim();
          if (arg.rol && arg.rol !== "TODOS" && arg.rol.trim()) params.rol = arg.rol.trim();
        }
        return {
          url: "/usuarios",
          params: Object.keys(params).length > 0 ? params : undefined,
        };
      },
      transformResponse: (response: unknown): Usuario[] => {
        if (Array.isArray(response)) {
          return response as Usuario[];
        }
        if (response && typeof response === "object" && "data" in response) {
          const d = (response as { data: unknown }).data;
          if (Array.isArray(d)) {
            return d as Usuario[];
          }
        }
        return [];
      },
      providesTags: (result) =>
        result
          ? [
            ...result.map(({ id }) => ({ type: "Usuario" as const, id })),
            { type: "Usuario", id: "LIST" },
          ]
          : [{ type: "Usuario", id: "LIST" }],
    }),

    getUsuarioById: builder.query<Usuario, number>({
      query: (id) => `/usuarios/${id}`,
      transformResponse: (response: unknown): Usuario => {
        if (response && typeof response === "object" && "data" in response) {
          return (response as { data: Usuario }).data;
        }
        return response as Usuario;
      },
      providesTags: (_result, _error, id) => [{ type: "Usuario", id }],
    }),

    crearUsuario: builder.mutation<Usuario, CrearUsuarioPayload>({
      query: (body) => ({
        url: "/usuarios",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Usuario", id: "LIST" },
        { type: "Persona", id: "LIST" },
        { type: "Persona", id: "BENEFICIARIOS_LIST" },
      ],
    }),

    actualizarUsuario: builder.mutation<Usuario, ActualizarUsuarioPayload>({
      query: ({ id, ...body }) => ({
        url: `/usuarios/${id}`,
        method: "PUT",
        body,
      }),
      transformResponse: (response: unknown): Usuario => {
        if (response && typeof response === "object" && "data" in response) {
          return (response as { data: Usuario }).data;
        }
        return response as Usuario;
      },
      async onQueryStarted({ id }, { dispatch, getState, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          parcharConsultas(dispatch, getState, "getUsuarios", (lista) => {
            const usuario = lista.find((item) => item.id === id);
            if (usuario) Object.assign(usuario, data);
          });
        } catch {
          // El servidor rechazó el cambio: la tabla conserva la fila anterior.
        }
      },
    }),

    /** Solo cambia la clave. Asistente y juez pueden usarla con cuentas de beneficiarios. */
    cambiarContrasenaUsuario: builder.mutation<Usuario, { id: number; password: string }>({
      query: ({ id, password }) => ({
        url: `/usuarios/${id}/password`,
        method: "PUT",
        body: { password },
      }),
    }),

    eliminarUsuario: builder.mutation<{ message?: string }, number>({
      query: (id) => ({
        url: `/usuarios/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [
        { type: "Usuario", id: "LIST" },
        { type: "Persona", id: "LIST" },
        { type: "Persona", id: "BENEFICIARIOS_LIST" },
      ],
    }),

    gestionBeneficiarios: builder.mutation<
      Usuario,
      { id: number; gestiona: boolean }
    >({
      query: ({ id, gestiona }) => ({
        url: `/usuarios/${id}/gestion-beneficiarios`,
        method: "PUT",
        body: { gestiona },
      }),
      transformResponse: (response: unknown): Usuario => {
        if (response && typeof response === "object" && "data" in response) {
          return (response as { data: Usuario }).data;
        }
        return response as Usuario;
      },
      async onQueryStarted({ id, gestiona }, { dispatch, getState, queryFulfilled }) {
        const parches = parcharConsultas(dispatch, getState, "getUsuarios", (lista) => {
          const usuario = lista.find((item) => item.id === id) as
            | (typeof lista[number] & { gestiona_beneficiarios?: boolean })
            | undefined;
          if (usuario) usuario.gestiona_beneficiarios = gestiona;
        });
        try {
          const { data } = await queryFulfilled;
          parcharConsultas(dispatch, getState, "getUsuarios", (lista) => {
            const usuario = lista.find((item) => item.id === id);
            if (usuario) Object.assign(usuario, data);
          });
        } catch {
          parches.forEach((parche) => parche.undo());
        }
      },
    }),
  }),
});

export const {
  useGetUsuariosQuery,
  useGetUsuarioByIdQuery,
  useCrearUsuarioMutation,
  useActualizarUsuarioMutation,
  useCambiarContrasenaUsuarioMutation,
  useEliminarUsuarioMutation,
  useGestionBeneficiariosMutation,
} = usuariosApi;
