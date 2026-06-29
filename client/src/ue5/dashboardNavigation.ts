import { useVenueStore } from "../store/venueStore";
import { useScenarioStore } from "../store/scenarioStore";
import { resolveClusterTag, resolveLandmarkTag } from "./tagRegistry";

export type DashboardView = "aerial" | "cluster" | "landmark";

export interface DashboardState {
  view: DashboardView;
  cluster: string | null;
  landmarkId: string | null;
  landmarkName: string | null;
  tag: string | null;
}

export function getDashboardState(): DashboardState {
  const { activeCluster, activeLandmark } = useVenueStore.getState();
  const view: DashboardView = !activeCluster
    ? "aerial"
    : activeLandmark
      ? "landmark"
      : "cluster";
  return {
    view,
    cluster: activeCluster,
    landmarkId: activeLandmark?.id ?? null,
    landmarkName: activeLandmark?.name ?? null,
    tag:
      view === "landmark"
        ? activeLandmark?.id ?? null
        : view === "cluster"
          ? activeCluster
          : null,
  };
}

export function navigateToAerial(): DashboardState {
  useScenarioStore.getState().setOpen(false);
  useVenueStore.getState().setActiveCluster(null);
  useVenueStore.getState().setActiveLandmark(null);
  useVenueStore.getState().setPhase("aerial");
  useVenueStore.getState().setAppReady(true);
  return getDashboardState();
}

export function navigateToCluster(tag: string): { ok: true; state: DashboardState } | { ok: false; error: string } {
  const cluster = resolveClusterTag(tag);
  if (!cluster) {
    return { ok: false, error: `Unknown cluster tag "${tag}". Use e.g. "Downtown Dubai" or "Dubai Marina".` };
  }
  useScenarioStore.getState().setOpen(false);
  useVenueStore.getState().setActiveLandmark(null);
  useVenueStore.getState().setActiveCluster(cluster);
  useVenueStore.getState().setPhase("aerial");
  useVenueStore.getState().setAppReady(true);
  return { ok: true, state: getDashboardState() };
}

export function navigateToLandmark(tag: string): { ok: true; state: DashboardState } | { ok: false; error: string } {
  const landmark = resolveLandmarkTag(tag);
  if (!landmark) {
    return { ok: false, error: `Unknown landmark tag "${tag}". Use landmark id (e.g. "burj-khalifa") or display name.` };
  }
  useScenarioStore.getState().setOpen(false);
  useVenueStore.getState().setActiveCluster(landmark.cluster);
  useVenueStore.getState().setActiveLandmark(landmark);
  useVenueStore.getState().setPhase("aerial");
  useVenueStore.getState().setAppReady(true);
  return { ok: true, state: getDashboardState() };
}
