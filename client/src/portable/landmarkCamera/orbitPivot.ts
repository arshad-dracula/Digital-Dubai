/**
 * Minimal orbit-pivot helpers for landmark camera transitions.
 * After flyToLandmark completes, left-drag rotates around the landmark.
 *
 * Requires window.Cesium on the viewer's page.
 */

function captureWorldCamera(viewer: any) {
  const C = window.Cesium;
  const camera = viewer.camera;
  return {
    position: C.Cartesian3.clone(camera.positionWC),
    heading: camera.heading,
    pitch: camera.pitch,
    roll: camera.roll,
  };
}

function restoreWorldCamera(viewer: any, state: ReturnType<typeof captureWorldCamera>) {
  const C = window.Cesium;
  viewer.camera.setView({
    destination: state.position,
    orientation: { heading: state.heading, pitch: state.pitch, roll: state.roll },
  });
}

function inOrbitTransform(viewer: any): boolean {
  const C = window.Cesium;
  return !C.Matrix4.equalsEpsilon(
    viewer.camera.transform,
    C.Matrix4.IDENTITY,
    C.Math.EPSILON10,
  );
}

/** Lock camera to orbit around `cartesian` with optional HeadingPitchRange framing. */
export function setLandmarkOrbitPivot(viewer: any, cartesian: any, hpr?: any) {
  if (!viewer || viewer.isDestroyed() || !cartesian) return;
  const C = window.Cesium;
  const transform = C.Transforms.eastNorthUpToFixedFrame(cartesian);
  viewer.camera.lookAtTransform(transform, hpr);
}

/** Exit orbit frame and restore world-space camera (call before cluster fly-back). */
export function clearLandmarkOrbitPivot(viewer: any) {
  if (!viewer || viewer.isDestroyed()) return;
  if (!inOrbitTransform(viewer)) return;
  const C = window.Cesium;
  const world = captureWorldCamera(viewer);
  viewer.camera.lookAtTransform(C.Matrix4.IDENTITY);
  restoreWorldCamera(viewer, world);
}
