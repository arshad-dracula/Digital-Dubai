/**
 * Broadcasts every non-navigation UI action (filters, layers, top-bar
 * panels, scenario planner) to Unreal as a bind event — the same transport
 * `ue5Bridge.ts` uses for view navigation. See README.md § UE5 bind events.
 *
 * Installed once by `installUE5Bridge()`. Subscribes directly to the
 * Zustand stores so every action fires its event regardless of whether it
 * came from an in-widget click or a future programmatic call — no need to
 * instrument each button individually.
 */
import { useFilterStore } from "../store/filterStore";
import { useUIStore } from "../store/uiStore";
import { useScenarioStore } from "../store/scenarioStore";
import { useVenueStore } from "../store/venueStore";
import type { FilterState } from "../types";
import { emitToUnreal } from "./emit";
import {
  BIND_EVENT_FILTER_CHANGED,
  BIND_EVENT_FILTER_NATIONALITY,
  BIND_EVENT_FILTER_CATEGORY,
  BIND_EVENT_FILTER_PAYMENT,
  BIND_EVENT_FILTER_DATE_RANGE,
  BIND_EVENT_FILTER_HOUR_RANGE,
  BIND_EVENT_FILTER_CLEARED,
  BIND_EVENT_LAYER_GENERIC,
  BIND_EVENT_FILTER_PANEL_TOGGLED,
  BIND_EVENT_LAYERS_PANEL_TOGGLED,
  BIND_EVENT_LAYOUT_CHANGED,
  BIND_EVENT_GLASS_OPACITY_CHANGED,
  BIND_EVENT_SCENARIO_OPENED,
  BIND_EVENT_SCENARIO_CLOSED,
  BIND_EVENT_SCENARIO_SECTOR_CHANGED,
  BIND_EVENT_SCENARIO_COUNT_CHANGED,
  BIND_EVENT_SCENARIO_MONTH_CHANGED,
  BIND_EVENT_SCENARIO_PLAYBACK_CHANGED,
  LAYER_KEYS,
  layerBindEvent,
  type LayerKey,
} from "./eventNames";

const IS_DEFAULT_FILTERS = (f: FilterState) =>
  f.nationalities.length === 0 &&
  f.categories.length === 0 &&
  f.schemes.length === 0 &&
  f.hour_min === 0 &&
  f.hour_max === 23 &&
  !f.date_start &&
  !f.date_end;

let installed = false;

export function installActionBridge() {
  if (installed) return;
  installed = true;

  // ── Filters ────────────────────────────────────────────────────────────
  useFilterStore.subscribe((state, prev) => {
    if (state.filters === prev.filters && state.layers === prev.layers) return;

    if (state.filters !== prev.filters) {
      const f = state.filters;
      const p = prev.filters;
      emitToUnreal(BIND_EVENT_FILTER_CHANGED, f);
      if (f.nationalities !== p.nationalities) emitToUnreal(BIND_EVENT_FILTER_NATIONALITY, { nationalities: f.nationalities });
      if (f.categories !== p.categories) emitToUnreal(BIND_EVENT_FILTER_CATEGORY, { categories: f.categories });
      if (f.schemes !== p.schemes) emitToUnreal(BIND_EVENT_FILTER_PAYMENT, { schemes: f.schemes });
      if (f.date_start !== p.date_start || f.date_end !== p.date_end) {
        emitToUnreal(BIND_EVENT_FILTER_DATE_RANGE, { date_start: f.date_start, date_end: f.date_end });
      }
      if (f.hour_min !== p.hour_min || f.hour_max !== p.hour_max) {
        emitToUnreal(BIND_EVENT_FILTER_HOUR_RANGE, { hour_min: f.hour_min, hour_max: f.hour_max });
      }
      if (IS_DEFAULT_FILTERS(f) && !IS_DEFAULT_FILTERS(p)) emitToUnreal(BIND_EVENT_FILTER_CLEARED, {});
    }

    // ── Layers ───────────────────────────────────────────────────────────
    if (state.layers !== prev.layers) {
      const changed = LAYER_KEYS.filter((k) => state.layers[k] !== prev.layers[k]) as LayerKey[];
      for (const layer of changed) {
        const payload = { layer, enabled: state.layers[layer] };
        emitToUnreal(BIND_EVENT_LAYER_GENERIC, payload);
        emitToUnreal(layerBindEvent(layer), payload);
      }
    }
  });

  // ── Top-bar panels / layout / glass opacity ─────────────────────────────
  useUIStore.subscribe((state, prev) => {
    if (state.filterPanelOpen !== prev.filterPanelOpen) {
      emitToUnreal(BIND_EVENT_FILTER_PANEL_TOGGLED, { open: state.filterPanelOpen });
    }
    if (state.layersPanelOpen !== prev.layersPanelOpen) {
      emitToUnreal(BIND_EVENT_LAYERS_PANEL_TOGGLED, { open: state.layersPanelOpen });
    }
    if (state.layout !== prev.layout) {
      emitToUnreal(BIND_EVENT_LAYOUT_CHANGED, { layout: state.layout });
    }
    if (state.glassOpacity !== prev.glassOpacity) {
      emitToUnreal(BIND_EVENT_GLASS_OPACITY_CHANGED, { glassOpacity: state.glassOpacity });
    }
  });

  // ── Scenario ("what-if") planner ────────────────────────────────────────
  useScenarioStore.subscribe((state, prev) => {
    if (state.open !== prev.open) {
      if (state.open) {
        emitToUnreal(BIND_EVENT_SCENARIO_OPENED, {
          cluster: useVenueStore.getState().activeCluster,
          sector: state.sector,
        });
      } else {
        emitToUnreal(BIND_EVENT_SCENARIO_CLOSED, {});
      }
    }
    if (state.sector !== prev.sector) {
      emitToUnreal(BIND_EVENT_SCENARIO_SECTOR_CHANGED, { sector: state.sector });
    }
    if (state.hypotheticalCount !== prev.hypotheticalCount) {
      emitToUnreal(BIND_EVENT_SCENARIO_COUNT_CHANGED, { count: state.hypotheticalCount });
    }
    if (state.months !== prev.months) {
      emitToUnreal(BIND_EVENT_SCENARIO_MONTH_CHANGED, { months: state.months });
    }
    if (state.playing !== prev.playing) {
      emitToUnreal(BIND_EVENT_SCENARIO_PLAYBACK_CHANGED, { playing: state.playing });
    }
  });
}
