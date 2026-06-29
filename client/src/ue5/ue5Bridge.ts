/**
 * UE5 Web Browser / WebView widget bridge.
 * See README.md § UE5 bind events for the full event catalog.
 */

import {
  getDashboardState,
  navigateToAerial,
  navigateToCluster,
  navigateToLandmark,
  type DashboardState,
} from "./dashboardNavigation";
import {
  BIND_EVENT_AERIAL,
  BIND_EVENT_CLUSTER_GENERIC,
  BIND_EVENT_LANDMARK_GENERIC,
  BIND_EVENT_VIEW_AERIAL,
  BIND_EVENT_VIEW_CHANGED,
  clusterBindEvent,
  getBindEventCatalog,
  landmarkBindEvent,
  listAllBindEventNames,
  type BindEventCatalog,
} from "./eventNames";
import { listClusterTags, listLandmarkTags } from "./tagRegistry";
import { useVenueStore } from "../store/venueStore";

export type UE5ViewHandler = (state: DashboardState) => void;

export interface DigitalDubaiDashboardAPI {
  setAerialView: () => DashboardState;
  setClusterView: (tag: string) => DashboardState | { error: string };
  setLandmarkView: (tag: string) => DashboardState | { error: string };
  getState: () => DashboardState;
  listClusterTags: () => string[];
  listLandmarkTags: () => ReturnType<typeof listLandmarkTags>;
  /** Full bind-event catalog (views, clusters, landmarks). */
  getBindEventCatalog: () => BindEventCatalog;
  /** Flat list of every event name emitted by this widget. */
  listBindEvents: () => string[];
  onAerialView: (handler: UE5ViewHandler) => () => void;
  onClusterView: (handler: UE5ViewHandler) => () => void;
  onLandmarkView: (handler: UE5ViewHandler) => () => void;
  onViewChanged: (handler: UE5ViewHandler) => () => void;
}

type HandlerMap = {
  aerial: Set<UE5ViewHandler>;
  cluster: Set<UE5ViewHandler>;
  landmark: Set<UE5ViewHandler>;
  changed: Set<UE5ViewHandler>;
};

const handlers: HandlerMap = {
  aerial: new Set(),
  cluster: new Set(),
  landmark: new Set(),
  changed: new Set(),
};

function emitToUnreal(event: string, state: DashboardState) {
  const payload = JSON.stringify(state);
  const w = window as any;

  if (w.ue?.interface?.broadcast) {
    try {
      w.ue.interface.broadcast(event, payload);
    } catch {
      /* UE plugin not present */
    }
  }

  if (w.ue?.interface?.call) {
    try {
      w.ue.interface.call(event, payload);
    } catch {
      /* alternate UE binding */
    }
  }

  if (w.chrome?.webview?.postMessage) {
    w.chrome.webview.postMessage({ event, ...state });
  }
}

function statesEqual(a: DashboardState, b: DashboardState): boolean {
  return (
    a.view === b.view &&
    a.cluster === b.cluster &&
    a.landmarkId === b.landmarkId
  );
}

function notifyHandlers(state: DashboardState, prev?: DashboardState | null) {
  if (prev && statesEqual(state, prev)) return;

  const view = state.view;

  if (view === "aerial") {
    handlers.aerial.forEach((h) => h(state));
    emitToUnreal(BIND_EVENT_AERIAL, state);
    emitToUnreal(BIND_EVENT_VIEW_AERIAL, state);
  } else if (view === "cluster" && state.cluster) {
    handlers.cluster.forEach((h) => h(state));
    emitToUnreal(BIND_EVENT_CLUSTER_GENERIC, state);
    emitToUnreal(clusterBindEvent(state.cluster), state);
  } else if (view === "landmark" && state.landmarkId) {
    handlers.landmark.forEach((h) => h(state));
    emitToUnreal(BIND_EVENT_LANDMARK_GENERIC, state);
    emitToUnreal(landmarkBindEvent(state.landmarkId), state);
    if (state.cluster) {
      emitToUnreal(clusterBindEvent(state.cluster), state);
    }
  }

  handlers.changed.forEach((h) => h(state));
  emitToUnreal(BIND_EVENT_VIEW_CHANGED, state);
  window.dispatchEvent(new CustomEvent("dd-dashboard-view", { detail: state }));
}

let lastState: DashboardState | null = null;

function afterNavigate(state: DashboardState) {
  const prev = lastState;
  lastState = state;
  notifyHandlers(state, prev);
  return state;
}

function addHandler(set: Set<UE5ViewHandler>, handler: UE5ViewHandler) {
  set.add(handler);
  return () => set.delete(handler);
}

export const DigitalDubaiDashboard: DigitalDubaiDashboardAPI = {
  setAerialView: () => afterNavigate(navigateToAerial()),

  setClusterView: (tag: string) => {
    const result = navigateToCluster(tag);
    if (!result.ok) return { error: result.error };
    return afterNavigate(result.state);
  },

  setLandmarkView: (tag: string) => {
    const result = navigateToLandmark(tag);
    if (!result.ok) return { error: result.error };
    return afterNavigate(result.state);
  },

  getState: getDashboardState,
  listClusterTags,
  listLandmarkTags,
  getBindEventCatalog,
  listBindEvents: listAllBindEventNames,

  onAerialView: (handler) => addHandler(handlers.aerial, handler),
  onClusterView: (handler) => addHandler(handlers.cluster, handler),
  onLandmarkView: (handler) => addHandler(handlers.landmark, handler),
  onViewChanged: (handler) => addHandler(handlers.changed, handler),
};

export function installUE5Bridge() {
  (window as any).DigitalDubaiDashboard = DigitalDubaiDashboard;

  window.addEventListener("message", (ev: MessageEvent) => {
    const data = ev.data;
    if (!data || typeof data !== "object") return;
    const cmd = (data as { cmd?: string; tag?: string }).cmd;
    const tag = (data as { tag?: string }).tag;
    if (cmd === "setAerialView") DigitalDubaiDashboard.setAerialView();
    if (cmd === "setClusterView" && tag) DigitalDubaiDashboard.setClusterView(tag);
    if (cmd === "setLandmarkView" && tag) DigitalDubaiDashboard.setLandmarkView(tag);
  });

  useVenueStore.subscribe((state, prev) => {
    if (
      state.activeCluster === prev.activeCluster &&
      state.activeLandmark?.id === prev.activeLandmark?.id
    ) {
      return;
    }
    const dashboardState = getDashboardState();
    const previous = lastState;
    lastState = dashboardState;
    notifyHandlers(dashboardState, previous);
  });

  navigateToAerial();
}

declare global {
  interface Window {
    DigitalDubaiDashboard: DigitalDubaiDashboardAPI;
  }
}
