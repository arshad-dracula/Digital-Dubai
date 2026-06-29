import { LANDMARKS } from "../data/landmarks";
import { CLUSTER_AREAS } from "../types";

const norm = (s: string) =>
  s.trim().toLowerCase().replace(/[\s_-]+/g, "");

const CLUSTER_TAGS = CLUSTER_AREAS.map((a) => a.cluster);
const uniqueClusters = [...new Set(CLUSTER_TAGS)];

export function listClusterTags(): string[] {
  return uniqueClusters;
}

export function listLandmarkTags(): Array<{ tag: string; name: string; cluster: string }> {
  return LANDMARKS.map((lm) => ({
    tag: lm.id,
    name: lm.name,
    cluster: lm.cluster,
  }));
}

export function resolveClusterTag(tag: string): string | null {
  const n = norm(tag);
  for (const cluster of uniqueClusters) {
    if (norm(cluster) === n) return cluster;
  }
  return null;
}

export function resolveLandmarkTag(tag: string): (typeof LANDMARKS)[number] | null {
  const raw = tag.trim();
  const n = norm(raw);
  return (
    LANDMARKS.find((lm) => lm.id === raw || norm(lm.id) === n || norm(lm.name) === n) ?? null
  );
}
