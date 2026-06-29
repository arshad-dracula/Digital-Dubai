/** Static metro context for scenario projections (no map layer). */
export function clusterMetro(cluster: string): {
  stations: number;
  access: number;
  note: string;
} {
  if (cluster === "Downtown Dubai") {
    return { stations: 4, access: 0.92, note: "BurJuman, ADCB, Financial Centre, Emirates Towers nearby" };
  }
  if (cluster === "Dubai Marina") {
    return { stations: 5, access: 0.95, note: "Marina, JLT, DMCC, Sobha Realty, Knowledge Village on the line" };
  }
  return { stations: 0, access: 0.5, note: "Limited metro access" };
}
