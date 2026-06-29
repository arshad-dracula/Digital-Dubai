// ============================================================
// Camera control — orbit pivot, pan, cinematic flights, lighting.
//
// MOUSE SCHEME (always — do not revert to Cesium defaults):
//   Left click   → select cluster / landmark
//   Left drag    → orbit / rotate (pivot = cursor or active landmark)
//   Middle drag  → pan (same pivot rules)
//   Right drag   → pan (same pivot rules)
//   Scroll       → zoom
// ============================================================

import { useVenueStore } from "../store/venueStore";
import { useDebugStore } from "../store/debugStore";

type Cartesian3 = any;

// Cinematic key positions (lng, lat, height, heading°, pitch°)
export const SPACE_VIEW = {
  lng: 54.5, lat: 24.0, height: 15_000_000, heading: 0, pitch: -90,
};
// Aerial overview that frames Downtown Dubai + Dubai Marina together
export const DUBAI_AERIAL = {
  lng: 55.20, lat: 24.92, height: 38_000, heading: 0, pitch: -55,
};
// Dubai marker (globe entry pulse sits here)
export const DUBAI_MARKER = { lng: 55.2708, lat: 25.2048 };

// Globe view = neutral daylight; city view = warm graded imagery.
interface LightingPreset {
  background: string;
  enableLighting: boolean;
  fog: boolean;
  fogDensity: number;
  fogMinBrightness: number;
  groundAtmosphere: boolean;
  waterMask: boolean;
  lightIntensity: number;
  sunAzimuth: number;
  sunElevation: number;
  hazeHue: number;
  hazeSaturation: number;
  hazeBrightness: number;
  imagery: { brightness: number; contrast: number; saturation: number; gamma: number };
}

const GLOBE_LIGHTING: LightingPreset = {
  background: "#000000",
  enableLighting: true,
  fog: false,
  fogDensity: 0,
  fogMinBrightness: 0,
  groundAtmosphere: true,
  waterMask: false,
  lightIntensity: 2.5,
  sunAzimuth: 57,
  sunElevation: 29,
  hazeHue: 0,
  hazeSaturation: 0,
  hazeBrightness: 0,
  imagery: { brightness: 1, contrast: 1, saturation: 1, gamma: 1 },
};

const CITY_LIGHTING: LightingPreset = {
  background: "#0d1117",
  enableLighting: true,
  fog: true,
  fogDensity: 0.0012,
  fogMinBrightness: 0.5,
  groundAtmosphere: true,
  waterMask: true,
  lightIntensity: 1.8,
  sunAzimuth: 23,
  sunElevation: 19,
  hazeHue: 0,
  hazeSaturation: 0.01,
  hazeBrightness: 0.2,
  imagery: { brightness: 1.05, contrast: 1.05, saturation: 1.45, gamma: 1.18 },
};

let _viewer: any = null;
let _orbitPivot: Cartesian3 | null = null;
let _panHandler: any = null;
let _rotatePivotHandler: any = null;
let _savedZoomTypes: any = null;
let _savedTranslateTypes: any = null;
let _savedTiltTypes: any = null;
let _savedLookTypes: any = null;

/** Lock Cesium's built-in bindings so only our handlers drive pan/rotate. */
function configureCameraInputs() {
  if (!_viewer) return;
  const C = window.Cesium;
  const controller = _viewer.scene.screenSpaceCameraController;

  if (_savedTranslateTypes === null) _savedTranslateTypes = controller.translateEventTypes;
  if (_savedTiltTypes === null) _savedTiltTypes = controller.tiltEventTypes;
  if (_savedZoomTypes === null) _savedZoomTypes = controller.zoomEventTypes;
  if (_savedLookTypes === null) _savedLookTypes = controller.lookEventTypes;

  controller.enableRotate = true;
  controller.enableTranslate = false;
  controller.enableTilt = false;
  controller.enableLook = false;
  controller.enableZoom = true;

  controller.rotateEventTypes = [C.CameraEventType.LEFT_DRAG];
  controller.translateEventTypes = [];
  controller.tiltEventTypes = [C.CameraEventType.PINCH];
  controller.lookEventTypes = [];
  controller.zoomEventTypes = [C.CameraEventType.WHEEL, C.CameraEventType.PINCH];
}

/** Re-apply input bindings after flights / lighting — Cesium can reset defaults. */
export function ensureCameraControls() {
  configureCameraInputs();
}

function cameraInOrbitTransform(): boolean {
  if (!_viewer) return false;
  const C = window.Cesium;
  return !C.Matrix4.equalsEpsilon(
    _viewer.camera.transform,
    C.Matrix4.IDENTITY,
    C.Math.EPSILON10,
  );
}

export function bindViewer(viewer: any) {
  _viewer = viewer;
  ensureCameraControls();
}

function applyLighting(mode: "globe" | "city") {
  if (!_viewer || _viewer.isDestroyed()) return;
  const C = window.Cesium;
  const scene = _viewer.scene;
  const cfg = mode === "globe" ? GLOBE_LIGHTING : CITY_LIGHTING;
  try {
    scene.backgroundColor = C.Color.fromCssColorString(cfg.background);
    scene.globe.enableLighting = cfg.enableLighting;
    scene.globe.showGroundAtmosphere = cfg.groundAtmosphere;
    scene.globe.depthTestAgainstTerrain = true;
    if ("showWaterEffect" in scene.globe) scene.globe.showWaterEffect = cfg.waterMask;

    try {
      scene.light = makeSunLight(cfg.sunAzimuth, cfg.sunElevation, cfg.lightIntensity);
    } catch {
      if (scene.light) scene.light.intensity = cfg.lightIntensity;
    }

    if (scene.skyAtmosphere) {
      scene.skyAtmosphere.show = true;
      scene.skyAtmosphere.hueShift = cfg.hazeHue;
      scene.skyAtmosphere.saturationShift = cfg.hazeSaturation;
      scene.skyAtmosphere.brightnessShift = cfg.hazeBrightness;
    }
    scene.fog.enabled = cfg.fog;
    scene.fog.density = cfg.fogDensity;
    scene.fog.minimumBrightness = cfg.fogMinBrightness;

    const layer = scene.imageryLayers.length ? scene.imageryLayers.get(0) : null;
    if (layer) {
      layer.brightness = cfg.imagery.brightness;
      layer.contrast = cfg.imagery.contrast;
      layer.saturation = cfg.imagery.saturation;
      layer.gamma = cfg.imagery.gamma;
    }
    scene.requestRender?.();
  } catch (e) {
    console.warn("applyLighting failed:", e);
  }
  ensureCameraControls();
}

function makeSunLight(azimuthDeg: number, elevationDeg: number, intensity: number) {
  const C = window.Cesium;
  const dubaiRef = C.Cartesian3.fromDegrees(55.27, 25.2, 0);
  const enuMat = C.Transforms.eastNorthUpToFixedFrame(dubaiRef);
  const az = C.Math.toRadians(azimuthDeg);
  const el = C.Math.toRadians(elevationDeg);
  const enuDir = new C.Cartesian3(
    Math.cos(el) * Math.sin(az),
    Math.cos(el) * Math.cos(az),
    Math.sin(el),
  );
  const ecefToSun = new C.Cartesian3();
  C.Matrix4.multiplyByPointAsVector(enuMat, enuDir, ecefToSun);
  C.Cartesian3.normalize(ecefToSun, ecefToSun);
  const dir = C.Cartesian3.negate(ecefToSun, new C.Cartesian3());
  return new C.DirectionalLight({ direction: dir, intensity });
}

export const applyGlobeLighting = () => applyLighting("globe");
export const applyCityLighting = () => applyLighting("city");

// ---- Orbit pivot ---------------------------------------------------
// Left-drag rotates around a world-space pivot via lookAtTransform.
// The offset from pivot → camera must be preserved whenever the frame
// changes, otherwise the view jumps and rotation feels like it orbits
// the camera instead of the picked point.

function captureWorldCamera() {
  const C = window.Cesium;
  const camera = _viewer.camera;
  return {
    position: C.Cartesian3.clone(camera.positionWC),
    heading: camera.heading,
    pitch: camera.pitch,
    roll: camera.roll,
  };
}

function restoreWorldCamera(state: ReturnType<typeof captureWorldCamera>) {
  const C = window.Cesium;
  _viewer.camera.setView({
    destination: state.position,
    orientation: { heading: state.heading, pitch: state.pitch, roll: state.roll },
  });
}

function worldToLocalOffset(pivot: Cartesian3, worldPoint: Cartesian3): Cartesian3 {
  const C = window.Cesium;
  const transform = C.Transforms.eastNorthUpToFixedFrame(pivot);
  const inv = C.Matrix4.inverse(transform, new C.Matrix4());
  return C.Matrix4.multiplyByPoint(inv, worldPoint, new C.Cartesian3());
}

function applyOrbitPivot(cartesian: Cartesian3) {
  const C = window.Cesium;
  const transform = C.Transforms.eastNorthUpToFixedFrame(cartesian);
  const offset = worldToLocalOffset(cartesian, _viewer.camera.positionWC);
  _viewer.camera.lookAtTransform(transform, offset);
  _orbitPivot = C.Cartesian3.clone(cartesian);
}

// Lock left-drag rotation to `cartesian` without moving the camera.
// Pass an optional HeadingPitchRange to lock an exact framing (e.g. after flyTo).
export function setOrbitPivot(cartesian: Cartesian3, hpr?: any) {
  if (!_viewer || !cartesian) return;
  if (hpr) {
    const C = window.Cesium;
    const transform = C.Transforms.eastNorthUpToFixedFrame(cartesian);
    _viewer.camera.lookAtTransform(transform, hpr);
    _orbitPivot = C.Cartesian3.clone(cartesian);
  } else {
    applyOrbitPivot(cartesian);
  }
  installPan();
}

function getLandmarkOrbitPivot(): Cartesian3 | null {
  if (!_viewer) return null;
  const lm = useVenueStore.getState().activeLandmark;
  if (!lm) return null;
  const C = window.Cesium;
  return C.Cartesian3.fromDegrees(lm.lng, lm.lat, lm.heightM * 0.5);
}

function pickPivotAtScreen(screenPos: any): Cartesian3 | null {
  if (!_viewer) return null;
  const C = window.Cesium;
  const scene = _viewer.scene;
  const camera = _viewer.camera;

  if (scene.pickPositionSupported) {
    const depthPick = scene.pickPosition(screenPos);
    if (C.defined(depthPick)) return depthPick;
  }

  const ray = camera.getPickRay(screenPos);
  if (!ray) return null;

  // Gaussian splat tilesets often miss depth picks — globe + ellipsoid still give
  // a stable ground pivot for cluster view rotation.
  const globeHit = scene.globe.pick(ray, scene);
  if (globeHit) return globeHit;

  const hit = C.IntersectionTests.rayEllipsoid(ray, scene.globe.ellipsoid);
  if (hit) return C.Ray.getPoint(ray, hit.start, new C.Cartesian3());

  // Last resort: pivot along the pick ray so rotate always has a target in cluster view.
  const carto = camera.positionCartographic;
  const fallbackDist = Math.max(carto.height * 0.5, 200);
  return C.Ray.getPoint(ray, fallbackDist, new C.Cartesian3());
}

function resolveOrbitPivot(screenPos: any): Cartesian3 | null {
  return getLandmarkOrbitPivot() ?? pickPivotAtScreen(screenPos);
}

export function clearOrbitPivot() {
  if (!_viewer) return;
  if (!_orbitPivot && !cameraInOrbitTransform()) return;
  const C = window.Cesium;
  const world = captureWorldCamera();
  _viewer.camera.lookAtTransform(C.Matrix4.IDENTITY);
  restoreWorldCamera(world);
  _orbitPivot = null;
}

function pivotNear(a: Cartesian3, b: Cartesian3, meters = 2): boolean {
  const C = window.Cesium;
  return C.Cartesian3.distance(a, b) < meters;
}

/** Pixels of movement — below this a left press is a click, not an orbit. */
const CLICK_DRAG_THRESHOLD = 5;

function lockOrbitPivotForDrag(screenPos: any) {
  const landmarkPivot = getLandmarkOrbitPivot();
  if (landmarkPivot) {
    if (_orbitPivot && pivotNear(_orbitPivot, landmarkPivot)) return;
    setOrbitPivot(landmarkPivot);
    return;
  }

  const pivot = pickPivotAtScreen(screenPos);
  if (!pivot) return;
  if (_orbitPivot && pivotNear(_orbitPivot, pivot)) return;
  setOrbitPivot(pivot);
}

// Prepare orbit pivot on LEFT_DOWN so Cesium's LEFT_DRAG rotate has a target.
// On LEFT_UP, if the gesture was a click (little movement), undo pivot + rotation.
export function installRotatePivot() {
  if (!_viewer || _rotatePivotHandler) return;
  const C = window.Cesium;
  ensureCameraControls();

  const handler = new C.ScreenSpaceEventHandler(_viewer.canvas);
  const controller = _viewer.scene.screenSpaceCameraController;
  let downPos: any = null;
  let gestureStartCamera: ReturnType<typeof captureWorldCamera> | null = null;

  const canOrbit = () =>
    controller.enableRotate && !useDebugStore.getState().drawingZone;

  handler.setInputAction((e: any) => {
    if (!canOrbit()) return;
    downPos = C.Cartesian2.clone(e.position);
    gestureStartCamera = captureWorldCamera();
    lockOrbitPivotForDrag(e.position);
  }, C.ScreenSpaceEventType.LEFT_DOWN);

  const finishGesture = (upPos: any) => {
    if (!downPos || !gestureStartCamera) {
      downPos = null;
      gestureStartCamera = null;
      return;
    }

    const isClick = C.Cartesian2.distance(downPos, upPos) < CLICK_DRAG_THRESHOLD;
    if (isClick) {
      const lmPivot = getLandmarkOrbitPivot();
      _viewer.camera.lookAtTransform(C.Matrix4.IDENTITY);
      restoreWorldCamera(gestureStartCamera);
      if (lmPivot) {
        applyOrbitPivot(lmPivot);
      } else {
        _orbitPivot = null;
      }
    }

    downPos = null;
    gestureStartCamera = null;
  };

  handler.setInputAction((e: any) => finishGesture(e.position), C.ScreenSpaceEventType.LEFT_UP);
  handler.setInputAction((e: any) => finishGesture(e.position), C.ScreenSpaceEventType.LEFT_UP_OUTSIDE);

  _rotatePivotHandler = handler;
}

/** Install custom pan + orbit-pivot handlers once per viewer. */
export function installCameraControls() {
  ensureCameraControls();
  installPan();
  installRotatePivot();
}

// Middle- & right-drag pan (custom — Cesium translate/tilt disabled above).
export function installPan() {
  if (!_viewer || _panHandler) return;
  const C = window.Cesium;
  ensureCameraControls();

  const handler = new C.ScreenSpaceEventHandler(_viewer.canvas);
  let panning = false;
  // pivot-mode start state
  let startX = 0, startY = 0;
  let startPivot: Cartesian3 | null = null;
  let startCameraWorld: Cartesian3 | null = null;
  let startHeading = 0;
  let unitsPerPixel = 0;
  // no-pivot mode incremental state
  let prevX = 0, prevY = 0;

  const begin = (pos: any) => {
    panning = true;
    prevX = pos.x; prevY = pos.y;
    if (!_orbitPivot) {
      const pivot = resolveOrbitPivot(pos);
      if (pivot) setOrbitPivot(pivot);
    }
    if (_orbitPivot) {
      startX = pos.x; startY = pos.y;
      startPivot = C.Cartesian3.clone(_orbitPivot);
      startCameraWorld = C.Cartesian3.clone(_viewer.camera.positionWC);
      startHeading = _viewer.camera.heading;
      const distance = C.Cartesian3.distance(startCameraWorld, startPivot);
      const fovy = _viewer.camera.frustum.fovy || C.Math.toRadians(60);
      const vh = _viewer.canvas.clientHeight;
      unitsPerPixel = (2 * distance * Math.tan(fovy / 2)) / vh;
    }
  };

  const moveWithPivot = (endPos: any) => {
    if (!startPivot || !startCameraWorld) return;
    const dx = endPos.x - startX;
    const dy = endPos.y - startY;
    const screenEast = -dx * unitsPerPixel;
    const screenNorth = dy * unitsPerPixel;
    const cosH = Math.cos(startHeading);
    const sinH = Math.sin(startHeading);
    const east = screenEast * cosH + screenNorth * sinH;
    const north = -screenEast * sinH + screenNorth * cosH;

    const enu = C.Transforms.eastNorthUpToFixedFrame(startPivot);
    const eastVec = C.Cartesian3.normalize(
      C.Matrix4.multiplyByPointAsVector(enu, new C.Cartesian3(1, 0, 0), new C.Cartesian3()),
      new C.Cartesian3());
    const northVec = C.Cartesian3.normalize(
      C.Matrix4.multiplyByPointAsVector(enu, new C.Cartesian3(0, 1, 0), new C.Cartesian3()),
      new C.Cartesian3());

    const delta = new C.Cartesian3();
    C.Cartesian3.multiplyByScalar(eastVec, east, delta);
    const northOffset = C.Cartesian3.multiplyByScalar(northVec, north, new C.Cartesian3());
    C.Cartesian3.add(delta, northOffset, delta);

    const newPivot = C.Cartesian3.add(startPivot, delta, new C.Cartesian3());
    const newCameraWorld = C.Cartesian3.add(startCameraWorld, delta, new C.Cartesian3());

    const transform = C.Transforms.eastNorthUpToFixedFrame(newPivot);
    const offset = worldToLocalOffset(newPivot, newCameraWorld);
    _viewer.camera.lookAtTransform(transform, offset);
    _orbitPivot = C.Cartesian3.clone(newPivot);
  };

  const moveNoPivot = (endPos: any) => {
    const ray1 = _viewer.camera.getPickRay(new C.Cartesian2(prevX, prevY));
    const ray2 = _viewer.camera.getPickRay(new C.Cartesian2(endPos.x, endPos.y));
    if (ray1 && ray2) {
      const p1 = _viewer.scene.globe.pick(ray1, _viewer.scene);
      const p2 = _viewer.scene.globe.pick(ray2, _viewer.scene);
      if (p1 && p2) {
        const delta = C.Cartesian3.subtract(p1, p2, new C.Cartesian3());
        C.Cartesian3.add(_viewer.camera.position, delta, _viewer.camera.position);
      }
    }
    prevX = endPos.x; prevY = endPos.y;
  };

  const move = (endPos: any) => {
    if (!panning) return;
    if (_orbitPivot) moveWithPivot(endPos);
    else moveNoPivot(endPos);
  };

  const end = () => { panning = false; startPivot = null; startCameraWorld = null; };

  handler.setInputAction((e: any) => begin(e.position), C.ScreenSpaceEventType.RIGHT_DOWN);
  handler.setInputAction((e: any) => begin(e.position), C.ScreenSpaceEventType.MIDDLE_DOWN);
  handler.setInputAction((e: any) => move(e.endPosition), C.ScreenSpaceEventType.MOUSE_MOVE);
  handler.setInputAction(end, C.ScreenSpaceEventType.RIGHT_UP);
  handler.setInputAction(end, C.ScreenSpaceEventType.MIDDLE_UP);
  handler.setInputAction(end, C.ScreenSpaceEventType.RIGHT_UP_OUTSIDE);
  handler.setInputAction(end, C.ScreenSpaceEventType.MIDDLE_UP_OUTSIDE);
  _panHandler = handler;
}

export function uninstallPan() {
  if (!_viewer || !_panHandler) return;
  _panHandler.destroy();
  _panHandler = null;
  if (_savedZoomTypes) {
    _viewer.scene.screenSpaceCameraController.zoomEventTypes = _savedZoomTypes;
    _savedZoomTypes = null;
  }
}

// ---- Flights -------------------------------------------------------
// Build a camera position so that looking at `target` with the given
// heading/pitch puts the target at screen centre (true orbit framing).
function orbitCameraPosition(target: Cartesian3, heightM: number, headingDeg: number, pitchDeg: number) {
  const C = window.Cesium;
  const headingRad = C.Math.toRadians(headingDeg);
  const pitchRad = C.Math.toRadians(pitchDeg);
  const enu = C.Transforms.eastNorthUpToFixedFrame(target);
  const eastVec = C.Matrix4.multiplyByPointAsVector(enu, new C.Cartesian3(1, 0, 0), new C.Cartesian3());
  const northVec = C.Matrix4.multiplyByPointAsVector(enu, new C.Cartesian3(0, 1, 0), new C.Cartesian3());
  const upVec = C.Matrix4.multiplyByPointAsVector(enu, new C.Cartesian3(0, 0, 1), new C.Cartesian3());
  const hDist = heightM / Math.tan(Math.abs(pitchRad));
  const pos = C.Cartesian3.clone(target);
  C.Cartesian3.add(pos, C.Cartesian3.multiplyByScalar(upVec, heightM, new C.Cartesian3()), pos);
  C.Cartesian3.add(pos, C.Cartesian3.multiplyByScalar(eastVec, -Math.sin(headingRad) * hDist, new C.Cartesian3()), pos);
  C.Cartesian3.add(pos, C.Cartesian3.multiplyByScalar(northVec, -Math.cos(headingRad) * hDist, new C.Cartesian3()), pos);
  return pos;
}

// Fly to a cluster/area, framing its centre on screen. The camera lands in
// the same free-navigation (identity) frame as the aerial view — no persistent
// lookAtTransform lock — so every mouse control (rotate-around-grab, wheel
// zoom, right/middle-drag pan) behaves identically in both views.
// `orbit` is kept for call-site compatibility but no longer locks a pivot.
export function flyToCluster(
  lng: number, lat: number, heightM: number,
  headingDeg = 0, pitchDeg = -55, _orbit = true,
) {
  if (!_viewer) return;
  const C = window.Cesium;
  // Return to free camera before flying — cluster view must not inherit a stale
  // lookAtTransform from landmark orbit or a partial drag.
  clearOrbitPivot();
  ensureCameraControls();
  const target = C.Cartesian3.fromDegrees(lng, lat, 0);
  const camPos = orbitCameraPosition(target, heightM, headingDeg, pitchDeg);
  _viewer.camera.flyTo({
    destination: camPos,
    orientation: {
      heading: C.Math.toRadians(headingDeg),
      pitch: C.Math.toRadians(pitchDeg),
      roll: 0,
    },
    duration: 2.2,
    easingFunction: C.EasingFunction.CUBIC_IN_OUT,
    complete: () => ensureCameraControls(),
  });
}

// Fly back out to the aerial overview (free orbit, no pivot lock).
export function flyToAerial() {
  if (!_viewer) return;
  const C = window.Cesium;
  clearOrbitPivot();
  ensureCameraControls();
  const d = DUBAI_AERIAL;
  _viewer.camera.flyTo({
    destination: C.Cartesian3.fromDegrees(d.lng, d.lat, d.height),
    orientation: {
      heading: C.Math.toRadians(d.heading),
      pitch: C.Math.toRadians(d.pitch),
      roll: 0,
    },
    duration: 2.0,
    easingFunction: C.EasingFunction.CUBIC_IN_OUT,
    complete: () => ensureCameraControls(),
  });
}

export function getOrbitPivot() {
  return _orbitPivot;
}

// ---- Globe entry / exit -------------------------------------------
// Set the very first frame: park the camera in space at a cinematic
// angle. Called synchronously right after viewer creation.
export function bootInSpace() {
  if (!_viewer) return;
  const C = window.Cesium;
  _viewer.camera.setView({
    destination: C.Cartesian3.fromDegrees(58.15909, 5.55746, 14_996_673),
    orientation: {
      heading: C.Math.toRadians(308.09),
      pitch: C.Math.toRadians(-63.52),
      roll: C.Math.toRadians(52.16),
    },
  });
  applyGlobeLighting();
}

// Gently swing the globe so Dubai is centred top-down. Resolves when
// the framing flight finishes so the caller can drop the marker.
export function centerGlobeOnDubai(): Promise<void> {
  return new Promise((resolve) => {
    if (!_viewer) return resolve();
    const C = window.Cesium;
    _viewer.camera.flyTo({
      destination: C.Cartesian3.fromDegrees(SPACE_VIEW.lng, SPACE_VIEW.lat, SPACE_VIEW.height),
      orientation: { heading: 0, pitch: C.Math.toRadians(-90), roll: 0 },
      duration: 2.5,
      easingFunction: C.EasingFunction.CUBIC_IN_OUT,
      complete: () => { ensureCameraControls(); resolve(); },
    });
  });
}

// The cinematic 4s fly-in: space → Dubai aerial overview. Switches to
// city lighting on arrival. Resolves when the camera lands.
export function flyToDubaiEntry(): Promise<void> {
  return new Promise((resolve) => {
    if (!_viewer) return resolve();
    const C = window.Cesium;
    clearOrbitPivot();
    const d = DUBAI_AERIAL;
    _viewer.camera.flyTo({
      destination: C.Cartesian3.fromDegrees(55.26392, 24.87415, 30_312),
      orientation: {
        heading: C.Math.toRadians(349.35),
        pitch: C.Math.toRadians(-45.26),
        roll: 0,
      },
      duration: 4.0,
      easingFunction: C.EasingFunction.CUBIC_IN_OUT,
      complete: () => {
        if (_viewer.isDestroyed()) return resolve();
        applyCityLighting();
        // settle into the framed aerial overview
        _viewer.camera.flyTo({
          destination: C.Cartesian3.fromDegrees(d.lng, d.lat, d.height),
          orientation: {
            heading: C.Math.toRadians(d.heading),
            pitch: C.Math.toRadians(d.pitch),
            roll: 0,
          },
          duration: 1.6,
          easingFunction: C.EasingFunction.CUBIC_IN_OUT,
          complete: () => { ensureCameraControls(); resolve(); },
        });
      },
    });
    // re-enable fog/atmosphere partway for a smooth haze transition
    setTimeout(() => applyCityLighting(), 2600);
  });
}

// Reverse the entry: fly back out to space and restore globe lighting.
export function goToGlobe(): Promise<void> {
  return new Promise((resolve) => {
    if (!_viewer) return resolve();
    const C = window.Cesium;
    clearOrbitPivot();
    applyGlobeLighting();
    _viewer.camera.flyTo({
      destination: C.Cartesian3.fromDegrees(SPACE_VIEW.lng, SPACE_VIEW.lat, SPACE_VIEW.height),
      orientation: { heading: 0, pitch: C.Math.toRadians(-90), roll: 0 },
      duration: 3.0,
      easingFunction: C.EasingFunction.CUBIC_IN_OUT,
      complete: () => { ensureCameraControls(); resolve(); },
    });
  });
}
