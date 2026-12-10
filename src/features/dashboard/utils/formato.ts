const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** "2026-12-10" → "jue 10 dic". */
export function formatearFecha(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso || "—";
  const fecha = new Date(y, m - 1, d);
  return `${DIAS[fecha.getDay()]} ${d} ${MESES[m - 1]}`;
}
