import { create } from "zustand";
import type { FilterState, LayerToggles, DayMode } from "../types";

interface FilterStore {
  filters: FilterState;
  layers: LayerToggles;
  toggleNationality: (n: string) => void;
  clearNationalities: () => void;
  setNationalities: (n: string[]) => void;
  toggleCategory: (c: string) => void;
  clearCategories: () => void;
  setCategories: (c: string[]) => void;
  toggleScheme: (s: string) => void;
  clearSchemes: () => void;
  setSchemes: (s: string[]) => void;
  setHourRange: (min: number, max: number) => void;
  setSortBy: (s: FilterState["sort_by"]) => void;
  setDayMode: (m: DayMode) => void;
  setDateRange: (start: string | null, end: string | null) => void;
  clearAllFilters: () => void;
  toggleLayer: (layer: keyof LayerToggles) => void;
}

const DEFAULT_FILTERS: FilterState = {
  nationalities: [],
  categories: [],
  schemes: [],
  hour_min: 0,
  hour_max: 23,
  sort_by: "total_spend",
  day_mode: "all",
  date_start: null,
  date_end: null,
};

const toggleIn = (list: string[], value: string) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export const useFilterStore = create<FilterStore>((set) => ({
  filters: { ...DEFAULT_FILTERS },
  layers: { heatmap: false, columns: true, flags: true, metro: false, bars3d: true },
  toggleNationality: (n) =>
    set((s) => ({
      filters: { ...s.filters, nationalities: toggleIn(s.filters.nationalities, n) },
    })),
  clearNationalities: () => set((s) => ({ filters: { ...s.filters, nationalities: [] } })),
  setNationalities: (nationalities) => set((s) => ({ filters: { ...s.filters, nationalities } })),
  toggleCategory: (c) =>
    set((s) => ({
      filters: { ...s.filters, categories: toggleIn(s.filters.categories, c) },
    })),
  clearCategories: () => set((s) => ({ filters: { ...s.filters, categories: [] } })),
  setCategories: (categories) => set((s) => ({ filters: { ...s.filters, categories } })),
  toggleScheme: (sc) =>
    set((s) => ({
      filters: { ...s.filters, schemes: toggleIn(s.filters.schemes, sc) },
    })),
  clearSchemes: () => set((s) => ({ filters: { ...s.filters, schemes: [] } })),
  setSchemes: (schemes) => set((s) => ({ filters: { ...s.filters, schemes } })),
  setHourRange: (hour_min, hour_max) =>
    set((s) => ({ filters: { ...s.filters, hour_min, hour_max } })),
  setSortBy: (sort_by) => set((s) => ({ filters: { ...s.filters, sort_by } })),
  setDayMode: (day_mode) => set((s) => ({ filters: { ...s.filters, day_mode } })),
  setDateRange: (date_start, date_end) =>
    set((s) => ({ filters: { ...s.filters, date_start, date_end } })),
  clearAllFilters: () => set({ filters: { ...DEFAULT_FILTERS } }),
  toggleLayer: (layer) => set((s) => ({ layers: { ...s.layers, [layer]: !s.layers[layer] } })),
}));

export const filtersToQuery = (f: FilterState): string => {
  const params = new URLSearchParams();
  if (f.nationalities.length) params.set("nationality", f.nationalities.join(","));
  if (f.categories.length) params.set("category", f.categories.join(","));
  if (f.schemes.length) params.set("scheme", f.schemes.join(","));
  params.set("hour_min", String(f.hour_min));
  params.set("hour_max", String(f.hour_max));
  if (f.day_mode !== "all") params.set("day_mode", f.day_mode);
  if (f.date_start) params.set("date_start", f.date_start);
  if (f.date_end) params.set("date_end", f.date_end);
  return params.toString();
};
