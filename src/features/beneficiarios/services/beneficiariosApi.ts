import { baseApi } from "@/shared/services/baseApi";
import type {
  Beneficiario,
  BeneficiarioFilterParams,
  BeneficiariosListado,
  BeneficiariosPaginacion,
  BeneficiariosResumen,
} from "../types/beneficiario.types";

function paginacionVacia(total: number): BeneficiariosPaginacion {
  return {
    total,
    page: 1,
    limit: total,
    current_page: 1,
    per_page: total,
    last_page: 1,
    has_more_pages: false,
    from: total > 0 ? 1 : null,
    to: total > 0 ? total : null,
  };
}

export const beneficiariosApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getBeneficiarios: builder.query<BeneficiariosListado, BeneficiarioFilterParams | void>({
      query: (params) => {
        const queryParams: Record<string, string | number> = {};
        if (params?.q?.trim()) {
          queryParams.q = params.q.trim();
        }
        if (params?.seguimiento && params.seguimiento !== "TODOS") {
          queryParams.seguimiento = params.seguimiento;
        }
        if (params?.estado && params.estado !== "TODOS") {
          queryParams.estado = params.estado;
        }
        if (params?.page && params.page > 0) {
          queryParams.page = params.page;
        }
        if (params?.limit && params.limit > 0) {
          queryParams.limit = params.limit;
        }

        return {
          url: "/beneficiarios",
          params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
        };
      },
      transformResponse: (response: unknown): BeneficiariosListado => {
        const cuerpo =
          response && typeof response === "object"
            ? (response as { data?: unknown; pagination?: Partial<BeneficiariosPaginacion>; resumen?: Partial<BeneficiariosResumen> })
            : {};
        const items = Array.isArray(cuerpo.data)
          ? (cuerpo.data as Beneficiario[])
          : Array.isArray(response)
            ? (response as Beneficiario[])
            : [];
        const paginacion = cuerpo.pagination ?? {};
        const resumen = cuerpo.resumen ?? {};
        const total = Number(paginacion.total ?? resumen.total ?? items.length);

        return {
          items,
          pagination: {
            ...paginacionVacia(total),
            ...paginacion,
            total,
            current_page: Number(paginacion.current_page ?? paginacion.page ?? 1),
            last_page: Number(paginacion.last_page ?? 1),
            has_more_pages: Boolean(paginacion.has_more_pages),
          },
          resumen: {
            total: Number(resumen.total ?? total),
            en_curso: Number(resumen.en_curso ?? 0),
            alertas: Number(resumen.alertas ?? 0),
            cumplen: Number(resumen.cumplen ?? 0),
          },
        };
      },
      providesTags: (result) =>
        result
          ? [
            ...result.items.map(({ id }) => ({ type: "Persona" as const, id })),
            { type: "Persona", id: "BENEFICIARIOS_LIST" },
          ]
          : [{ type: "Persona", id: "BENEFICIARIOS_LIST" }],
    }),

    getBeneficiarioById: builder.query<Beneficiario, string | number>({
      query: (id) => `/beneficiarios/${id}`,
      transformResponse: (response: unknown): Beneficiario => {
        if (response && typeof response === "object" && "data" in response) {
          return (response as { data: Beneficiario }).data;
        }
        return response as Beneficiario;
      },
      providesTags: (_result, _error, id) => [{ type: "Persona", id }],
    }),
  }),
});

export const {
  useGetBeneficiariosQuery,
  useGetBeneficiarioByIdQuery,
} = beneficiariosApi;
