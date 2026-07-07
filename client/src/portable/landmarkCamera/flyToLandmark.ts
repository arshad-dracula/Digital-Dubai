import { LANDMARK_CAMERA_DEFAULTS } from "./defaults";
import { clearLandmarkOrbitPivot, setLandmarkOrbitPivot } from "./orbitPivot";
import type { LandmarkCameraOffset, LandmarkCameraTarget } from "./types";

export { LANDMARK_CAMERA_DEFAULTS } from "./defaults";
export type { LandmarkCameraOffset, LandmarkCameraTarget } from "./types";
export { clearLandmarkOrbitPivot, setLandmarkOrbitPivot } from "./orbitPivot";

/**
 * Cinematic fly-in to a landmark: frames the building with flyToBoundingSphere,
 * then locks an orbit pivot so drag rotates around it.
 */
export function flyToLandmark(
  viewer: any,
  landmark: LandmarkCameraTarget,
  offset: Partial<LandmarkCameraOffset> = {},
  onComplete?: () => void,
): void {
  if (!viewer || viewer.isDestroyed()) return;
  const C = window.Cesium;
  const cfg = { ...LANDMARK_CAMERA_DEFAULTS, ...offset };

  const roofH = landmark.heightM;
  const center = C.Cartesian3.fromDegrees(landmark.lng, landmark.lat, roofH * 0.55);
  const hpr = new C.HeadingPitchRange(
    C.Math.toRadians(cfg.headingDeg),
    C.Math.toRadians(cfg.pitchDeg),
    cfg.distFactor * Math.max(roofH, 100),
  );

  clearLandmarkOrbitPivot(viewer);

  viewer.camera.flyToBoundingSphere(
    new C.BoundingSphere(center, Math.max(roofH * 1.5, 150)),
    {
      duration: cfg.durationSec,
      offset: hpr,
      complete: () => {
        if (viewer.isDestroyed()) return;
        setLandmarkOrbitPivot(viewer, center, hpr);
        onComplete?.();
      },
    },
  );
}
