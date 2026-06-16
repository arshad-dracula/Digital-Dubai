import { create } from "zustand";
import type { FilterState, LayerToggles } from "../types";

interface FilterStore {
  filters: FilterState;
  layers: LayerToggles;
  toggleNationality: (n: string) => void;
  clearNationalities: () => void;
  toggleCategory: (c: string) => void;
  clearCategories: () => void;
  toggleScheme: (s: string) => void;
  clearSchemes: () => void;
  setHourRange: (min: number, max: number) => void;
  setSortBy: (s: FilterState["sort_by"]) => void;
  toggleLayer: (layer: keyof LayerToggles) => void;
}

const toggleIn = (list: string[], value: string) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export const useFilterStore = create<FilterStore>((set) => ({
  filters: {
    nationalities: [],
    categories: [],
    schemes: [],
    hour_min: 0,
    hour_max: 23,
    sort_by: "total_spend",
  },
  layers: { heatmap: true, columns: true, flags: true },
  toggleNationality: (n) =>
    set((s) => ({
      filters: { ...s.filters, nationalities: toggleIn(s.filters.nationalities, n) },
    })),
  clearNationalities: () => set((s) => ({ filters: { ...s.filters, nationalities: [] } })),
  toggleCategory: (c) =>
    set((s) => ({
      filters: { ...s.filters, categories: toggleIn(s.filters.categories, c) },
    })),
  clearCategories: () => set((s) => ({ filters: { ...s.filters, categories: [] } })),
  toggleScheme: (sc) =>
    set((s) => ({
      filters: { ...s.filters, schemes: toggleIn(s.filters.schemes, sc) },
    })),
  clearSchemes: () => set((s) => ({ filters: { ...s.filters, schemes: [] } })),
  setHourRange: (hour_min, hour_max) =>
    set((s) => ({ filters: { ...s.filters, hour_min, hour_max } })),
  setSortBy: (sort_by) => set((s) => ({ filters: { ...s.filters, sort_by } })),
  toggleLayer: (layer) => set((s) => ({ layers: { ...s.layers, [layer]: !s.layers[layer] } })),
}));

export const filtersToQuery = (f: FilterState): string => {
  const params = new URLSearchParams();
  if (f.nationalities.length) params.set("nationality", f.nationalities.join(","));
  if (f.categories.length) params.set("category", f.categories.join(","));
  if (f.schemes.length) params.set("scheme", f.schemes.join(","));
  params.set("hour_min", String(f.hour_min));
  params.set("hour_max", String(f.hour_max));
  return params.toString();
};
