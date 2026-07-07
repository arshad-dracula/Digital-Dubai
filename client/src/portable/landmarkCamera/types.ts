/** Minimum landmark fields required for camera framing. */
export interface LandmarkCameraTarget {
  id: string;
  lng: number;
  lat: number;
  /** Building / POI height above ground in metres. */
  heightM: number;
}

/** Tunable framing passed to flyToLandmark (debug panel defaults shown). */
export interface LandmarkCameraOffset {
  pitchDeg: number;
  headingDeg: number;
  /** Camera distance = distFactor × max(heightM, 100). */
  distFactor: number;
  durationSec?: number;
}
