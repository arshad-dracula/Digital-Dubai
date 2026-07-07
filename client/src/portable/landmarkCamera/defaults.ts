import type { LandmarkCameraOffset } from "./types";

/** PropVR defaults — match debugStore landmark camera offset fields. */
export const LANDMARK_CAMERA_DEFAULTS: Required<LandmarkCameraOffset> = {
  pitchDeg: -30,
  headingDeg: 20,
  distFactor: 5,
  durationSec: 1.8,
};
