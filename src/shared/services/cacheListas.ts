import { baseApi } from "./baseApi";

type Parche = { undo: () => void };
type Despacho = (accion: unknown) => Parche;

/**
 * Recorre las copias en caché de un endpoint (cada combinación de filtros)
 * y las modifica en memoria. La pantalla que ya las muestra se actualiza
 * sin volver a llamar al API.
 */
export function parcharConsultas(
  dispatch: Despacho,
  getState: () => unknown,
  endpoint: string,
  receta: (lista: Array<{ id: number }>, args: unknown) => void,
): Parche[] {
  const argsList = baseApi.util.selectCachedArgsForQuery(
    getState() as never,
    endpoint as never,
  );

  return argsList.map((args) =>
    dispatch(
      baseApi.util.updateQueryData(endpoint as never, args as never, (draft) => {
        receta(draft as unknown as Array<{ id: number }>, args);
      }),
    ),
  );
}

export function deshacer(parches: Parche[]) {
  parches.forEach((parche) => parche.undo());
}
