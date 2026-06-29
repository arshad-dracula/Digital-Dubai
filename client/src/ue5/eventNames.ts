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

export interface BindEventCatalog {
  /** Fired for any navigation (UI click or UE command). */
  global: string[];
  /** City-wide / aerial dashboard. */
  aerial: string[];
  /** Generic + one event per cluster tag. */
  cluster: { tag: string; event: string }[];
  /** Generic + one event per landmark id. */
  landmark: { tag: string; name: string; cluster: string; event: string }[];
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
  };
}

export function listAllBindEventNames(): string[] {
  const cat = getBindEventCatalog();
  return [
    ...cat.global,
    ...cat.aerial,
    ...cat.cluster.map((c) => c.event),
    ...cat.landmark.map((l) => l.event),
  ];
}
