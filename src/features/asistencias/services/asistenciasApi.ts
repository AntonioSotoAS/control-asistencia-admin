import { baseApi } from "@/shared/services/baseApi";
import { deshacer, parcharConsultas } from "@/shared/services/cacheListas";
import type { Beneficiario } from "@/features/beneficiarios/types/beneficiario.types";
import type {
  SesionAsistencia,
  RegistrarSesionPayload,
  ListarSesionesParams,
  SesionesListado,
  SesionesPaginacion,
} from "../types/asistencia.types";

function normalizeSesion(item: Partial<SesionAsistencia> & Record<string, unknown>): SesionAsistencia {
  const persona = (item.persona || {}) as Record<string, unknown>;
  const hito = (item.hito || {}) as Record<string, unknown>;

  const beneficiarioNombre =
    (item.beneficiarioNombre as string) ||
    (persona.nombre as string) ||
    (item.nombre as string) ||
    (item.nombre_beneficiario as string) ||
    (item.persona_id ? `Persona #${item.persona_id}` : "Beneficiario");

  const beneficiarioDni =
    (item.beneficiarioDni as string) ||
    (persona.dni as string) ||
    (item.dni as string) ||
    "—";

  const hitoNombre =
    (item.hitoNombre as string) ||
    (hito.titulo as string) ||
    (hito.nombre as string) ||
    (item.hito_id ? `Hito #${item.hito_id}` : "Sesión de Control");

  const asistio = Boolean(item.asistio);
  const rawEstado = (item.estado as string) || (asistio ? "PRESENTE" : "PENDIENTE");
  const estado = rawEstado.toUpperCase();

  const rawMetodo = (item.metodo as string) || "PANEL_WEB";
  const metodo = rawMetodo.toUpperCase();

  const rawHora = (item.hora as string) || (item.hora_marcado as string);
  const hora = rawHora || (typeof item.created_at === "string" ? item.created_at.split("T")[1]?.slice(0, 5) : "—");

  return {
    id: Number(item.id),
    persona_id: item.persona_id ? Number(item.persona_id) : undefined,
    hito_id: item.hito_id ? Number(item.hito_id) : undefined,
    numero: item.numero ? Number(item.numero) : undefined,
    fecha: (item.fecha as string) || (typeof item.created_at === "string" ? item.created_at.split("T")[0] : "—"),
    hora,
    tipo: (item.tipo as string) || "presencial",
    asistio,
    programada: Boolean(item.programada),
    comprobante: (item.comprobante as string) || null,
    comprobante_url: (item.comprobante_url as string) || null,
    notas: (item.notas as string) || null,
    estado,
    metodo,
    observacion: (item.observacion as string) || (item.notas as string) || null,
    created_at: (item.created_at as string) || undefined,
    updated_at: (item.updated_at as string) || undefined,
    persona: item.persona as SesionAsistencia["persona"],
    hito: item.hito as SesionAsistencia["hito"],
    beneficiarioNombre,
    beneficiarioDni,
    hitoNombre,
  };
}

export const asistenciasApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSesiones: builder.query<SesionAsistencia[], ListarSesionesParams | void>({
      query: (params) => {
        if (!params) {
          return "/sesiones";
        }
        const queryParams: Record<string, string | number> = {};
        if (params.persona_id) {
          queryParams.persona_id = params.persona_id;
        }
        if (params.hito_id) {
          queryParams.hito_id = params.hito_id;
        }
        if (params.q?.trim()) {
          queryParams.q = params.q.trim();
        }

        return {
          url: "/sesiones",
          params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
        };
      },
      transformResponse: (response: unknown): SesionAsistencia[] => {
        let rawList: (Partial<SesionAsistencia> & Record<string, unknown>)[] = [];

        if (Array.isArray(response)) {
          rawList = response;
        } else if (response && typeof response === "object" && "data" in response) {
          const d = (response as { data: unknown }).data;
          if (Array.isArray(d)) {
            rawList = d;
          }
        }

        return rawList.map(normalizeSesion);
      },
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Sesion" as const, id })),
              { type: "Sesion", id: "LIST" },
            ]
          : [{ type: "Sesion", id: "LIST" }],
    }),

    getSesionesPaginadas: builder.query<SesionesListado, ListarSesionesParams | void>({
      query: (params) => {
        const queryParams: Record<string, string | number> = {
          page: params?.page && params.page > 0 ? params.page : 1,
          limit: params?.limit && params.limit > 0 ? params.limit : 15,
        };
        if (params?.q?.trim()) queryParams.q = params.q.trim();
        if (params?.persona_id) queryParams.persona_id = params.persona_id;
        if (params?.hito_id) queryParams.hito_id = params.hito_id;

        return { url: "/sesiones", params: queryParams };
      },
      transformResponse: (response: unknown): SesionesListado => {
        const cuerpo =
          response && typeof response === "object"
            ? (response as { data?: unknown; pagination?: Partial<SesionesPaginacion> })
            : {};
        const crudo = Array.isArray(cuerpo.data) ? cuerpo.data : [];
        const items = crudo.map((item) =>
          normalizeSesion(item as Partial<SesionAsistencia> & Record<string, unknown>),
        );
        const paginacion = cuerpo.pagination ?? {};
        const total = Number(paginacion.total ?? items.length);

        return {
          items,
          pagination: {
            total,
            page: Number(paginacion.page ?? paginacion.current_page ?? 1),
            limit: Number(paginacion.limit ?? paginacion.per_page ?? items.length),
            current_page: Number(paginacion.current_page ?? paginacion.page ?? 1),
            per_page: Number(paginacion.per_page ?? paginacion.limit ?? items.length),
            last_page: Number(paginacion.last_page ?? 1),
            has_more_pages: Boolean(paginacion.has_more_pages),
            from: paginacion.from ?? (total > 0 ? 1 : null),
            to: paginacion.to ?? (total > 0 ? items.length : null),
          },
        };
      },
      providesTags: (result) =>
        result
          ? [
              ...result.items.map(({ id }) => ({ type: "Sesion" as const, id })),
              { type: "Sesion", id: "LIST" },
            ]
          : [{ type: "Sesion", id: "LIST" }],
    }),

    registrarSesion: builder.mutation<SesionAsistencia, RegistrarSesionPayload>({
      query: (body) => {
        const formData = new FormData();
        formData.append("fecha", body.fecha);
        formData.append("tipo", body.tipo || "presencial");
        formData.append("asistio", String(body.asistio ?? true));

        if (body.persona_id) formData.append("persona_id", String(body.persona_id));
        if (body.hito_id || body.hitoId) formData.append("hito_id", String(body.hito_id || body.hitoId));
        if (body.numero) formData.append("numero", String(body.numero));
        if (body.hora) formData.append("hora", body.hora);

        const notas = body.notas || body.observacion;
        if (notas) formData.append("notas", notas);
        if (body.estado) formData.append("estado", body.estado);
        if (body.metodo) formData.append("metodo", body.metodo);

        if (body.comprobante instanceof File) {
          formData.append("comprobante", body.comprobante);
        }

        return {
          url: "/sesiones",
          method: "POST",
          body: formData,
        };
      },
      invalidatesTags: (_result, _error, body) => {
        const hitoId = body.hito_id ?? body.hitoId;
        return [
          { type: "Sesion" as const, id: "LIST" },
          { type: "Hito" as const, id: "LIST" },
          ...(hitoId != null ? [{ type: "Hito" as const, id: Number(hitoId) }] : []),
        ];
      },
    }),

    anularAsistencia: builder.mutation<SesionAsistencia, number>({
      query: (id) => ({
        url: `/sesiones/${id}/asistencia`,
        method: "DELETE",
      }),
      async onQueryStarted(id, { dispatch, getState, queryFulfilled }) {
        let personaId: number | undefined;
        let teniaAsistencia = false;
        const parches = parcharConsultas(dispatch, getState, "getSesiones", (lista) => {
          const sesion = lista.find((item) => item.id === id) as SesionAsistencia | undefined;
          if (!sesion) return;
          personaId = sesion.persona_id;
          teniaAsistencia = Boolean(sesion.asistio);
          sesion.asistio = false;
          sesion.estado = "PROGRAMADA";
          sesion.comprobante = null;
          sesion.comprobante_url = null;
          sesion.notas = null;
          sesion.observacion = null;
        });
        if (personaId != null && teniaAsistencia) {
          parches.push(
            ...parcharConsultas(dispatch, getState, "getBeneficiarios", (borrador) => {
              const lista = Array.isArray(borrador)
                ? borrador
                : ((borrador as unknown as { items?: typeof borrador }).items ?? []);
              const beneficiario = lista.find((item) => item.id === personaId) as
                | Beneficiario
                | undefined;
              const hito = beneficiario?.hito;
              if (!hito) return;
              hito.asistencias = Math.max(0, hito.asistencias - 1);
              const requeridas = Math.max(1, hito.sesiones_requeridas);
              hito.progreso = Math.round((hito.asistencias / requeridas) * 100);
              hito.completado = hito.asistencias >= hito.sesiones_requeridas;
            }),
          );
        }
        try {
          await queryFulfilled;
          dispatch(baseApi.util.invalidateTags([{ type: "Sesion", id: "LIST" }]));
        } catch {
          deshacer(parches);
        }
      },
    }),

    eliminarSesion: builder.mutation<{ message?: string }, number>({
      query: (id) => ({
        url: `/sesiones/${id}`,
        method: "DELETE",
      }),
      async onQueryStarted(id, { dispatch, getState, queryFulfilled }) {
        let personaId: number | undefined;
        let teniaAsistencia = false;
        const parches = parcharConsultas(dispatch, getState, "getSesiones", (lista) => {
          const index = lista.findIndex((item) => item.id === id);
          if (index < 0) return;
          const sesion = lista[index] as SesionAsistencia;
          personaId = sesion.persona_id;
          teniaAsistencia = Boolean(sesion.asistio);
          lista.splice(index, 1);
        });
        if (personaId != null) {
          parches.push(
            ...parcharConsultas(dispatch, getState, "getBeneficiarios", (borrador) => {
              const lista = Array.isArray(borrador)
                ? borrador
                : ((borrador as unknown as { items?: typeof borrador }).items ?? []);
              const beneficiario = lista.find((item) => item.id === personaId) as
                | Beneficiario
                | undefined;
              const hito = beneficiario?.hito;
              if (!hito || !teniaAsistencia) return;
              hito.asistencias = Math.max(0, hito.asistencias - 1);
              const requeridas = Math.max(1, hito.sesiones_requeridas);
              hito.progreso = Math.round((hito.asistencias / requeridas) * 100);
              hito.completado = hito.asistencias >= hito.sesiones_requeridas;
            }),
          );
        }
        try {
          await queryFulfilled;
          dispatch(baseApi.util.invalidateTags([{ type: "Sesion", id: "LIST" }]));
        } catch {
          deshacer(parches);
        }
      },
    }),

    reprogramarFechaSesion: builder.mutation<SesionAsistencia, { id: number; fecha: string }>({
      query: ({ id, fecha }) => ({
        url: `/sesiones/${id}/fecha`,
        method: "PUT",
        body: { fecha },
      }),
      async onQueryStarted({ id, fecha }, { dispatch, getState, queryFulfilled }) {
        let hitoId: number | undefined;
        const parches = parcharConsultas(dispatch, getState, "getSesiones", (lista) => {
          const sesion = lista.find((item) => item.id === id) as SesionAsistencia | undefined;
          if (!sesion) return;
          hitoId = sesion.hito_id;
          sesion.fecha = fecha;
        });
        try {
          await queryFulfilled;
          if (hitoId != null) {
            dispatch(
              baseApi.util.invalidateTags([
                { type: "Hito", id: hitoId },
                { type: "Hito", id: "LIST" },
              ]),
            );
          }
        } catch {
          deshacer(parches);
        }
      },
    }),
  }),
});

export const {
  useGetSesionesQuery,
  useGetSesionesPaginadasQuery,
  useRegistrarSesionMutation,
  useAnularAsistenciaMutation,
  useEliminarSesionMutation,
  useReprogramarFechaSesionMutation,
} = asistenciasApi;

// Aliases para máxima compatibilidad con componentes existentes
export const useGetAsistenciasQuery = useGetSesionesQuery;
export const useRegistrarAsistenciaMutation = useRegistrarSesionMutation;
export const useReprogramarFechaAsistenciaMutation = useReprogramarFechaSesionMutation;
