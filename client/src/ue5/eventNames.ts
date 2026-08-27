import { LANDMARKS } from "../data/landmarks";
import { listClusterTags } from "./tagRegistry";

/** Blueprint-safe suffix: "Downtown Dubai" → "Downtown_Dubai", "burj-khalifa" → "burj_khalifa". */
export function toBindEventSuffix(tag: string): string {
  return tag
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export const BIND_EVENT_AERIAL = "OnDashboardAerialView";
export const BIND_EVENT_VIEW_AERIAL = "OnDashboardView_Aerial";
export const BIND_EVENT_CLUSTER_GENERIC = "OnDashboardClusterView";
export const BIND_EVENT_LANDMARK_GENERIC = "OnDashboardLandmarkView";
export const BIND_EVENT_VIEW_CHANGED = "OnDashboardViewChanged";

export function clusterBindEvent(cluster: string): string {
  return `OnDashboardCluster_${toBindEventSuffix(cluster)}`;
}

export function landmarkBindEvent(landmarkId: string): string {
  return `OnDashboardLandmark_${toBindEventSuffix(landmarkId)}`;
}

// ── Filters (client/src/store/filterStore.ts) ──────────────────────────────
export const BIND_EVENT_FILTER_CHANGED = "OnDashboardFilterChanged";
export const BIND_EVENT_FILTER_NATIONALITY = "OnDashboardFilter_Nationality";
export const BIND_EVENT_FILTER_CATEGORY = "OnDashboardFilter_Category";
export const BIND_EVENT_FILTER_PAYMENT = "OnDashboardFilter_Payment";
export const BIND_EVENT_FILTER_DATE_RANGE = "OnDashboardFilter_DateRange";
export const BIND_EVENT_FILTER_HOUR_RANGE = "OnDashboardFilter_HourRange";
export const BIND_EVENT_FILTER_CLEARED = "OnDashboardFilterCleared";

// ── Layers (client/src/store/filterStore.ts → `layers`) ────────────────────
export const LAYER_KEYS = ["heatmap", "columns", "flags", "metro", "bars3d"] as const;
export type LayerKey = (typeof LAYER_KEYS)[number];
export const BIND_EVENT_LAYER_GENERIC = "OnDashboardLayerToggled";

export function layerBindEvent(layer: LayerKey): string {
  return `OnDashboardLayer_${toBindEventSuffix(layer)}`;
}

// ── UI chrome (client/src/store/uiStore.ts) ─────────────────────────────────
export const BIND_EVENT_FILTER_PANEL_TOGGLED = "OnDashboardFilterPanelToggled";
export const BIND_EVENT_LAYERS_PANEL_TOGGLED = "OnDashboardLayersPanelToggled";
export const BIND_EVENT_LAYOUT_CHANGED = "OnDashboardLayoutChanged";
export const BIND_EVENT_GLASS_OPACITY_CHANGED = "OnDashboardGlassOpacityChanged";

// ── Scenario Planner (client/src/store/scenarioStore.ts) ───────────────────
export const BIND_EVENT_SCENARIO_OPENED = "OnDashboardScenarioOpened";
export const BIND_EVENT_SCENARIO_CLOSED = "OnDashboardScenarioClosed";
export const BIND_EVENT_SCENARIO_SECTOR_CHANGED = "OnDashboardScenarioSectorChanged";
export const BIND_EVENT_SCENARIO_COUNT_CHANGED = "OnDashboardScenarioCountChanged";
export const BIND_EVENT_SCENARIO_MONTH_CHANGED = "OnDashboardScenarioMonthChanged";
export const BIND_EVENT_SCENARIO_PLAYBACK_CHANGED = "OnDashboardScenarioPlaybackChanged";


export interface BindEventCatalog {
  /** Fired for any navigation (UI click or UE command). */
  global: string[];
  /** City-wide / aerial dashboard. */
  aerial: string[];
  /** Generic + one event per cluster tag. */
  cluster: { tag: string; event: string }[];
  /** Generic + one event per landmark id. */
  landmark: { tag: string; name: string; cluster: string; event: string }[];
  /** Filter panel — nationality/category/payment/date/hour changes. */
  filters: string[];
  /** Layer toggles — generic + one event per layer. */
  layers: { tag: LayerKey | "*"; event: string }[];
  /** Top-bar panels, layout preset, glass opacity. */
  ui: string[];
  /** Scenario ("what-if") planner. */
  scenario: string[];
}

export function getBindEventCatalog(): BindEventCatalog {
  const clusters = listClusterTags();
  const landmarks = LANDMARKS.map((lm) => ({
    tag: lm.id,
    name: lm.name,
    cluster: lm.cluster,
    event: landmarkBindEvent(lm.id),
  }));

  return {
    global: [BIND_EVENT_VIEW_CHANGED],
    aerial: [BIND_EVENT_AERIAL, BIND_EVENT_VIEW_AERIAL],
    cluster: [
      { tag: "*", event: BIND_EVENT_CLUSTER_GENERIC },
      ...clusters.map((tag) => ({ tag, event: clusterBindEvent(tag) })),
    ],
    landmark: [
      { tag: "*", name: "(any landmark)", cluster: "*", event: BIND_EVENT_LANDMARK_GENERIC },
      ...landmarks,
    ],
    filters: [
      BIND_EVENT_FILTER_CHANGED,
      BIND_EVENT_FILTER_NATIONALITY,
      BIND_EVENT_FILTER_CATEGORY,
      BIND_EVENT_FILTER_PAYMENT,
      BIND_EVENT_FILTER_DATE_RANGE,
      BIND_EVENT_FILTER_HOUR_RANGE,
      BIND_EVENT_FILTER_CLEARED,
    ],
    layers: [
      { tag: "*", event: BIND_EVENT_LAYER_GENERIC },
      ...LAYER_KEYS.map((tag) => ({ tag, event: layerBindEvent(tag) })),
    ],
    ui: [
      BIND_EVENT_FILTER_PANEL_TOGGLED,
      BIND_EVENT_LAYERS_PANEL_TOGGLED,
      BIND_EVENT_LAYOUT_CHANGED,
      BIND_EVENT_GLASS_OPACITY_CHANGED,
    ],
    scenario: [
      BIND_EVENT_SCENARIO_OPENED,
      BIND_EVENT_SCENARIO_CLOSED,
      BIND_EVENT_SCENARIO_SECTOR_CHANGED,
      BIND_EVENT_SCENARIO_COUNT_CHANGED,
      BIND_EVENT_SCENARIO_MONTH_CHANGED,
      BIND_EVENT_SCENARIO_PLAYBACK_CHANGED,
    ],
  };
}

export function listAllBindEventNames(): string[] {
  const cat = getBindEventCatalog();
  return [
    ...cat.global,
    ...cat.aerial,
    ...cat.cluster.map((c) => c.event),
    ...cat.landmark.map((l) => l.event),
    ...cat.filters,
    ...cat.layers.map((l) => l.event),
    ...cat.ui,
    ...cat.scenario,
  ];
}
