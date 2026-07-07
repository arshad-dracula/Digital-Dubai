import { useEffect, useRef } from "react";
import { flyToLandmark, clearLandmarkOrbitPivot } from "./flyToLandmark";
import type { LandmarkCameraOffset, LandmarkCameraTarget } from "./types";

export interface UseLandmarkCameraTransitionOptions {
  viewer: any;
  /** When false, no camera moves (e.g. globe phase). */
  enabled: boolean;
  activeLandmark: LandmarkCameraTarget | null;
  /** Called when landmark panel closes and view should restore (e.g. fly to cluster). */
  onRestoreView?: () => void;
  /** Pitch / heading / distance — typically from a debug or settings store. */
  cameraOffset?: Partial<LandmarkCameraOffset>;
}

/**
 * React hook: fly to landmark on select, restore view on deselect.
 * Wire `setActiveLandmark` from pin click or list row — this hook handles camera only.
 */
export function useLandmarkCameraTransition({
  viewer,
  enabled,
  activeLandmark,
  onRestoreView,
  cameraOffset,
}: UseLandmarkCameraTransitionOptions) {
  const prevRef = useRef<LandmarkCameraTarget | null>(null);

  useEffect(() => {
    const had = prevRef.current;
    prevRef.current = activeLandmark;

    if (!enabled || !viewer || viewer.isDestroyed()) return;

    if (activeLandmark && had?.id !== activeLandmark.id) {
      flyToLandmark(viewer, activeLandmark, cameraOffset);
      return;
    }

    if (had && !activeLandmark) {
      clearLandmarkOrbitPivot(viewer);
      onRestoreView?.();
    }
  }, [viewer, enabled, activeLandmark, onRestoreView, cameraOffset]);
}
