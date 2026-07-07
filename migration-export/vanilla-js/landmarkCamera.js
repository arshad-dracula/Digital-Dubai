/**
 * Landmark camera transition — vanilla JS (no React/TypeScript).
 * Requires window.Cesium and a Cesium Viewer instance.
 *
 * Usage:
 *   import { flyToLandmark, handleLandmarkSelectionChange } from './landmarkCamera.js';
 */

export const LANDMARK_CAMERA_DEFAULTS = {
  pitchDeg: -30,
  headingDeg: 20,
  distFactor: 5,
  durationSec: 1.8,
};

function captureWorldCamera(viewer) {
  const C = window.Cesium;
  const camera = viewer.camera;
  return {
    position: C.Cartesian3.clone(camera.positionWC),
    heading: camera.heading,
    pitch: camera.pitch,
    roll: camera.roll,
  };
}

function restoreWorldCamera(viewer, state) {
  const C = window.Cesium;
  viewer.camera.setView({
    destination: state.position,
    orientation: { heading: state.heading, pitch: state.pitch, roll: state.roll },
  });
}

function inOrbitTransform(viewer) {
  const C = window.Cesium;
  return !C.Matrix4.equalsEpsilon(
    viewer.camera.transform,
    C.Matrix4.IDENTITY,
    C.Math.EPSILON10,
  );
}

export function setLandmarkOrbitPivot(viewer, cartesian, hpr) {
  if (!viewer || viewer.isDestroyed?.() || !cartesian) return;
  const C = window.Cesium;
  const transform = C.Transforms.eastNorthUpToFixedFrame(cartesian);
  viewer.camera.lookAtTransform(transform, hpr);
}

export function clearLandmarkOrbitPivot(viewer) {
  if (!viewer || viewer.isDestroyed?.()) return;
  if (!inOrbitTransform(viewer)) return;
  const C = window.Cesium;
  const world = captureWorldCamera(viewer);
  viewer.camera.lookAtTransform(C.Matrix4.IDENTITY);
  restoreWorldCamera(viewer, world);
}

/**
 * Fly to a landmark and lock orbit pivot on complete.
 * @param {object} landmark - { id, lng, lat, heightM }
 * @param {object} [offset] - partial LANDMARK_CAMERA_DEFAULTS
 * @param {Function} [onComplete]
 */
export function flyToLandmark(viewer, landmark, offset = {}, onComplete) {
  if (!viewer || viewer.isDestroyed?.()) return;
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
        if (viewer.isDestroyed?.()) return;
        setLandmarkOrbitPivot(viewer, center, hpr);
        onComplete?.();
      },
    },
  );
}

/**
 * Call when activeLandmark changes (replaces React useLandmarkCameraTransition).
 * @param {object} opts
 * @param {object} opts.viewer - Cesium viewer
 * @param {boolean} opts.enabled - e.g. not in globe mode
 * @param {object|null} opts.prevLandmark
 * @param {object|null} opts.nextLandmark - { id, lng, lat, heightM }
 * @param {object} [opts.cameraOffset]
 * @param {Function} [opts.onRestoreView] - fly back to cluster (your existing function)
 */
export function handleLandmarkSelectionChange({
  viewer,
  enabled,
  prevLandmark,
  nextLandmark,
  cameraOffset,
  onRestoreView,
}) {
  if (!enabled || !viewer || viewer.isDestroyed?.()) return;

  if (nextLandmark && prevLandmark?.id !== nextLandmark.id) {
    flyToLandmark(viewer, nextLandmark, cameraOffset);
    return;
  }

  if (prevLandmark && !nextLandmark) {
    clearLandmarkOrbitPivot(viewer);
    onRestoreView?.();
  }
}
