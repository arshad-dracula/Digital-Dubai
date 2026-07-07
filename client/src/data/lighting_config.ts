// ============================================================
// PropVR — Dubai Real Estate Digital Twin — Lighting Configuration
// ============================================================
// This file is the SOURCE OF TRUTH for default lighting settings.
// To update: open the app with ?debug, tweak sliders, click
// "Copy Config", then paste values below as LIGHTING_DEFAULTS /
// GLOBE_LIGHTING_DEFAULTS. Commit & deploy — every browser/device
// gets these defaults. Use debug Save/Load only for intentional per-browser overrides.
// ============================================================

/** Bump when shipped defaults change — stale localStorage saves are ignored on Load. */
export const LIGHTING_CONFIG_VERSION = 5;

/** Full Cesium lighting / render settings (internal app shape). */
export interface LightingSettings {
  background: string;
  enableLighting: boolean;
  atmosphere: boolean;
  groundAtmosphere: boolean;
  fog: boolean;
  shadows: boolean;
  fxaa: boolean;
  hdr: boolean;
  depthTest: boolean;
  waterMask: boolean;
  msaa: number;
  renderScale: number;
  fov: number;
  intensity: number;
  hour: number;
  month: number;
  sunAz: number;
  sunEl: number;
  fogDensity: number;
  fogBright: number;
  hazeHue: number;
  hazeSat: number;
  hazeBright: number;
  globeBright: number;
  contrast: number;
  tintR: number;
  tintG: number;
  tintB: number;
  saturation: number;
  gamma: number;
  sceneBright: number;
  sceneContrast: number;
  sceneSat: number;
  sceneGamma: number;
  sceneR: number;
  sceneG: number;
  sceneB: number;
  osmR: number;
  osmG: number;
  osmB: number;
  osmBrightness: number;
  osmShadowBright: number;
  osmShadowR: number;
  osmShadowG: number;
  osmShadowB: number;
  clouds: boolean;
  cloudCoverage: number;
  cloudAlt: number;
  bloom: boolean;
  bloomInt: number;
  ao: boolean;
  aoInt: number;
  vignette: boolean;
  vignetteInt: number;
  vignetteSoft: number;
}

/** Basemap + scene grade + OSM tints + post FX — copyable between view presets. */
export const COLOR_GRADING_KEYS = [
  "globeBright",
  "contrast",
  "tintR",
  "tintG",
  "tintB",
  "saturation",
  "gamma",
  "sceneBright",
  "sceneContrast",
  "sceneSat",
  "sceneGamma",
  "sceneR",
  "sceneG",
  "sceneB",
  "osmR",
  "osmG",
  "osmB",
  "osmBrightness",
  "osmShadowBright",
  "osmShadowR",
  "osmShadowG",
  "osmShadowB",
  "bloom",
  "bloomInt",
  "ao",
  "aoInt",
  "vignette",
  "vignetteInt",
  "vignetteSoft",
] as const satisfies readonly (keyof LightingSettings)[];

export type ColorGradingKey = (typeof COLOR_GRADING_KEYS)[number];

export function pickColorGrading(settings: LightingSettings): Partial<LightingSettings> {
  return Object.fromEntries(
    COLOR_GRADING_KEYS.map((key) => [key, settings[key]]),
  ) as Partial<LightingSettings>;
}

/** Dubai / city aerial — synced from PropVR `LIGHTING_DEFAULTS`. */
export const AERIAL_LIGHTING_DEFAULTS: LightingSettings = {
  background: "#87CEEB",
  enableLighting: true,
  atmosphere: true,
  groundAtmosphere: true,
  fog: true,
  fogDensity: 0.0012,
  fogBright: 1,
  hazeHue: 0,
  hazeSat: 0.01,
  hazeBright: 1,
  shadows: false,
  fxaa: false,
  hdr: false,
  depthTest: true,
  waterMask: true,
  intensity: 3,
  hour: 12,
  month: 5,
  globeBright: 2,
  contrast: 0.75,
  tintR: 54,
  tintG: 11,
  tintB: 15,
  saturation: 1.75,
  gamma: 1.5,
  osmR: 230,
  osmG: 230,
  osmB: 255,
  clouds: true,
  cloudCoverage: 25,
  cloudAlt: 1500,
  bloom: false,
  bloomInt: 0,
  ao: false,
  aoInt: 0.5,
  sunAz: 23,
  sunEl: 19,
  sceneR: 0,
  sceneG: 0,
  sceneB: 0,
  sceneBright: 0.01,
  sceneContrast: 1.05,
  sceneSat: 1.1,
  sceneGamma: 1,
  msaa: 1,
  renderScale: 1,
  fov: 75,
  osmBrightness: 0,
  osmShadowBright: 5,
  osmShadowR: 255,
  osmShadowG: 210,
  osmShadowB: 255,
  vignette: true,
  vignetteInt: 0.45,
  vignetteSoft: 0.25,
};

/** @deprecated Use AERIAL_LIGHTING_DEFAULTS */
export const LIGHTING_DEFAULTS = AERIAL_LIGHTING_DEFAULTS;

/** Cluster close-up — same grade as aerial (vanilla app has no separate cluster preset). */
export const CLUSTER_LIGHTING_DEFAULTS: LightingSettings = {
  ...AERIAL_LIGHTING_DEFAULTS,
};

/** Globe entry — synced from PropVR `GLOBE_LIGHTING_DEFAULTS`. */
export const GLOBE_LIGHTING_DEFAULTS: LightingSettings = {
  background: "#000000",
  enableLighting: true,
  atmosphere: true,
  groundAtmosphere: true,
  fog: false,
  fogDensity: 0,
  fogBright: 0,
  hazeHue: 0,
  hazeSat: 0,
  hazeBright: 0,
  shadows: false,
  fxaa: false,
  hdr: false,
  depthTest: true,
  waterMask: false,
  intensity: 2.5,
  hour: 9,
  month: 6,
  globeBright: 1,
  contrast: 1,
  tintR: 0,
  tintG: 0,
  tintB: 0,
  saturation: 1,
  gamma: 1,
  osmR: 255,
  osmG: 255,
  osmB: 255,
  clouds: false,
  cloudCoverage: 0,
  cloudAlt: 2000,
  bloom: false,
  bloomInt: 0,
  ao: false,
  aoInt: 0,
  sunAz: 57,
  sunEl: 29,
  sceneR: 5,
  sceneG: 0,
  sceneB: 0,
  sceneBright: 0,
  sceneContrast: 1.3,
  sceneSat: 1.5,
  sceneGamma: 1,
  msaa: 4,
  renderScale: 1,
  fov: 60,
  osmBrightness: 1,
  osmShadowBright: 0,
  osmShadowR: 255,
  osmShadowG: 255,
  osmShadowB: 255,
  vignette: false,
  vignetteInt: 0,
  vignetteSoft: 0.3,
};

export type LightingViewKey = "globe" | "aerial" | "cluster";

export const LIGHTING_VIEW_LABELS: Record<LightingViewKey, string> = {
  globe: "Globe View",
  aerial: "Aerial View",
  cluster: "Cluster View",
};

const TRANSITION_MS: Partial<Record<`${LightingViewKey}-${LightingViewKey}`, number>> = {
  "globe-aerial": 5600,
  "aerial-globe": 3000,
  "aerial-cluster": 2200,
  "cluster-aerial": 2200,
  "globe-cluster": 5000,
  "cluster-globe": 3000,
};

/** Default cross-fade duration when switching scene lighting presets. */
export function getLightingTransitionDuration(
  from: LightingViewKey,
  to: LightingViewKey,
): number {
  if (from === to) return 0;
  return TRANSITION_MS[`${from}-${to}`] ?? 2500;
}

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpBool(a: boolean, b: boolean, t: number): boolean {
  return t >= 0.5 ? b : a;
}

/** Smoothly blend two lighting presets (t ∈ [0, 1]). */
export function lerpLightingSettings(
  a: LightingSettings,
  b: LightingSettings,
  t: number,
): LightingSettings {
  const fogDensityA = a.fog ? a.fogDensity : 0;
  const fogDensityB = b.fog ? b.fogDensity : 0;
  const fogDensity = lerpNum(fogDensityA, fogDensityB, t);
  const vignetteInt = lerpNum(a.vignette ? a.vignetteInt : 0, b.vignette ? b.vignetteInt : 0, t);

  return {
    background: lerpHex(a.background, b.background, t),
    enableLighting: lerpBool(a.enableLighting, b.enableLighting, t),
    atmosphere: lerpBool(a.atmosphere, b.atmosphere, t),
    groundAtmosphere: lerpBool(a.groundAtmosphere, b.groundAtmosphere, t),
    fog: fogDensity > 0.00001,
    shadows: lerpBool(a.shadows, b.shadows, t),
    fxaa: lerpBool(a.fxaa, b.fxaa, t),
    hdr: lerpBool(a.hdr, b.hdr, t),
    depthTest: lerpBool(a.depthTest, b.depthTest, t),
    waterMask: lerpBool(a.waterMask, b.waterMask, t),
    msaa: Math.round(lerpNum(a.msaa, b.msaa, t)),
    renderScale: lerpNum(a.renderScale, b.renderScale, t),
    fov: lerpNum(a.fov, b.fov, t),
    intensity: lerpNum(a.intensity, b.intensity, t),
    hour: Math.round(lerpNum(a.hour, b.hour, t)),
    month: Math.round(lerpNum(a.month, b.month, t)),
    sunAz: lerpNum(a.sunAz, b.sunAz, t),
    sunEl: lerpNum(a.sunEl, b.sunEl, t),
    fogDensity,
    fogBright: lerpNum(a.fogBright, b.fogBright, t),
    hazeHue: lerpNum(a.hazeHue, b.hazeHue, t),
    hazeSat: lerpNum(a.hazeSat, b.hazeSat, t),
    hazeBright: lerpNum(a.hazeBright, b.hazeBright, t),
    globeBright: lerpNum(a.globeBright, b.globeBright, t),
    contrast: lerpNum(a.contrast, b.contrast, t),
    tintR: lerpNum(a.tintR, b.tintR, t),
    tintG: lerpNum(a.tintG, b.tintG, t),
    tintB: lerpNum(a.tintB, b.tintB, t),
    saturation: lerpNum(a.saturation, b.saturation, t),
    gamma: lerpNum(a.gamma, b.gamma, t),
    sceneBright: lerpNum(a.sceneBright, b.sceneBright, t),
    sceneContrast: lerpNum(a.sceneContrast, b.sceneContrast, t),
    sceneSat: lerpNum(a.sceneSat, b.sceneSat, t),
    sceneGamma: lerpNum(a.sceneGamma, b.sceneGamma, t),
    sceneR: lerpNum(a.sceneR, b.sceneR, t),
    sceneG: lerpNum(a.sceneG, b.sceneG, t),
    sceneB: lerpNum(a.sceneB, b.sceneB, t),
    osmR: Math.round(lerpNum(a.osmR, b.osmR, t)),
    osmG: Math.round(lerpNum(a.osmG, b.osmG, t)),
    osmB: Math.round(lerpNum(a.osmB, b.osmB, t)),
    osmBrightness: lerpNum(a.osmBrightness, b.osmBrightness, t),
    osmShadowBright: lerpNum(a.osmShadowBright, b.osmShadowBright, t),
    osmShadowR: Math.round(lerpNum(a.osmShadowR, b.osmShadowR, t)),
    osmShadowG: Math.round(lerpNum(a.osmShadowG, b.osmShadowG, t)),
    osmShadowB: Math.round(lerpNum(a.osmShadowB, b.osmShadowB, t)),
    clouds: lerpBool(a.clouds, b.clouds, t),
    cloudCoverage: lerpNum(a.cloudCoverage, b.cloudCoverage, t),
    cloudAlt: lerpNum(a.cloudAlt, b.cloudAlt, t),
    bloom: lerpBool(a.bloom, b.bloom, t),
    bloomInt: lerpNum(a.bloomInt, b.bloomInt, t),
    ao: lerpBool(a.ao, b.ao, t),
    aoInt: lerpNum(a.aoInt, b.aoInt, t),
    vignette: vignetteInt > 0.01,
    vignetteInt,
    vignetteSoft: lerpNum(a.vignetteSoft, b.vignetteSoft, t),
  };
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

export function getLightingDefaults(view: LightingViewKey): LightingSettings {
  if (view === "globe") return { ...GLOBE_LIGHTING_DEFAULTS };
  if (view === "cluster") return { ...CLUSTER_LIGHTING_DEFAULTS };
  return { ...AERIAL_LIGHTING_DEFAULTS };
}

export const LIGHTING_STORAGE_KEY: Record<LightingViewKey, string> = {
  globe: "digital-dubai-lighting-globe-v3",
  aerial: "digital-dubai-lighting-aerial-v4",
  cluster: "digital-dubai-lighting-cluster-v3",
};

/** Legacy localStorage keys — ignored so old saves don't override PropVR defaults. */
export const LEGACY_LIGHTING_STORAGE_KEY: Partial<Record<LightingViewKey, string>> = {
  globe: "digital-dubai-lighting-globe-v2",
  aerial: "digital-dubai-lighting-aerial-v3",
  cluster: "digital-dubai-lighting-cluster-v2",
};

/** Reference-repo JSON shape (for copy/paste from ?debug "Copy JSON"). */
export interface ReferenceLightingConfig {
  configVersion?: number;
  enableLighting?: boolean;
  atmosphere?: boolean;
  groundAtmosphere?: boolean;
  fog?: boolean;
  fogDensity?: number;
  fogMinBrightness?: number;
  hazeHue?: number;
  hazeSaturation?: number;
  hazeBrightness?: number;
  shadows?: boolean;
  fxaa?: boolean;
  hdr?: boolean;
  depthTestTerrain?: boolean;
  waterMask?: boolean;
  lightIntensity?: number;
  sunHourUTC?: number;
  sunMonth?: number;
  globeBrightness?: number;
  contrast?: number;
  tintR?: number;
  tintG?: number;
  tintB?: number;
  saturation?: number;
  gamma?: number;
  osmBuildingColor?: { r: number; g: number; b: number };
  clouds?: boolean;
  cloudCoverage?: number;
  cloudAltitude?: number;
  bloom?: boolean;
  bloomIntensity?: number;
  ambientOcclusion?: boolean;
  aoIntensity?: number;
  sunAzimuth?: number;
  sunElevation?: number;
  sceneR?: number;
  sceneG?: number;
  sceneB?: number;
  sceneBrightness?: number;
  sceneContrast?: number;
  sceneSaturation?: number;
  sceneGamma?: number;
  msaaSamples?: number;
  renderScale?: number;
  cameraFov?: number;
  osmBrightness?: number;
  osmShadowBrightness?: number;
  osmShadowR?: number;
  osmShadowG?: number;
  osmShadowB?: number;
  vignette?: boolean;
  vignetteIntensity?: number;
  vignetteSoftness?: number;
}

/** Convert reference-repo lighting JSON → app LightingSettings. */
export function fromReferenceLighting(
  ref: ReferenceLightingConfig,
  base: LightingSettings,
): LightingSettings {
  return {
    ...base,
    enableLighting: ref.enableLighting ?? base.enableLighting,
    atmosphere: ref.atmosphere ?? base.atmosphere,
    groundAtmosphere: ref.groundAtmosphere ?? base.groundAtmosphere,
    fog: ref.fog ?? base.fog,
    fogDensity: ref.fogDensity ?? base.fogDensity,
    fogBright: ref.fogMinBrightness ?? base.fogBright,
    hazeHue: ref.hazeHue ?? base.hazeHue,
    hazeSat: ref.hazeSaturation ?? base.hazeSat,
    hazeBright: ref.hazeBrightness ?? base.hazeBright,
    shadows: ref.shadows ?? base.shadows,
    fxaa: ref.fxaa ?? base.fxaa,
    hdr: ref.hdr ?? base.hdr,
    depthTest: ref.depthTestTerrain ?? base.depthTest,
    waterMask: ref.waterMask ?? base.waterMask,
    intensity: ref.lightIntensity ?? base.intensity,
    hour: ref.sunHourUTC ?? base.hour,
    month: ref.sunMonth ?? base.month,
    globeBright: ref.globeBrightness ?? base.globeBright,
    contrast: ref.contrast ?? base.contrast,
    tintR: ref.tintR ?? base.tintR,
    tintG: ref.tintG ?? base.tintG,
    tintB: ref.tintB ?? base.tintB,
    saturation: ref.saturation ?? base.saturation,
    gamma: ref.gamma ?? base.gamma,
    osmR: ref.osmBuildingColor?.r ?? base.osmR,
    osmG: ref.osmBuildingColor?.g ?? base.osmG,
    osmB: ref.osmBuildingColor?.b ?? base.osmB,
    clouds: ref.clouds ?? base.clouds,
    cloudCoverage: ref.cloudCoverage ?? base.cloudCoverage,
    cloudAlt: ref.cloudAltitude ?? base.cloudAlt,
    bloom: ref.bloom ?? base.bloom,
    bloomInt: ref.bloomIntensity ?? base.bloomInt,
    ao: ref.ambientOcclusion ?? base.ao,
    aoInt: ref.aoIntensity ?? base.aoInt,
    sunAz: ref.sunAzimuth ?? base.sunAz,
    sunEl: ref.sunElevation ?? base.sunEl,
    sceneR: ref.sceneR ?? base.sceneR,
    sceneG: ref.sceneG ?? base.sceneG,
    sceneB: ref.sceneB ?? base.sceneB,
    sceneBright: ref.sceneBrightness ?? base.sceneBright,
    sceneContrast: ref.sceneContrast ?? base.sceneContrast,
    sceneSat: ref.sceneSaturation ?? base.sceneSat,
    sceneGamma: ref.sceneGamma ?? base.sceneGamma,
    msaa: ref.msaaSamples ?? base.msaa,
    renderScale: ref.renderScale ?? base.renderScale,
    fov: ref.cameraFov ?? base.fov,
    osmBrightness: ref.osmBrightness ?? base.osmBrightness,
    osmShadowBright: ref.osmShadowBrightness ?? base.osmShadowBright,
    osmShadowR: ref.osmShadowR ?? base.osmShadowR,
    osmShadowG: ref.osmShadowG ?? base.osmShadowG,
    osmShadowB: ref.osmShadowB ?? base.osmShadowB,
    vignette: ref.vignette ?? base.vignette,
    vignetteInt: ref.vignetteIntensity ?? base.vignetteInt,
    vignetteSoft: ref.vignetteSoftness ?? base.vignetteSoft,
  };
}

/** Export app settings → reference-repo JSON (for ?debug Copy Config). */
export function toReferenceLighting(s: LightingSettings): ReferenceLightingConfig {
  return {
    configVersion: LIGHTING_CONFIG_VERSION,
    enableLighting: s.enableLighting,
    atmosphere: s.atmosphere,
    groundAtmosphere: s.groundAtmosphere,
    fog: s.fog,
    fogDensity: s.fogDensity,
    fogMinBrightness: s.fogBright,
    hazeHue: s.hazeHue,
    hazeSaturation: s.hazeSat,
    hazeBrightness: s.hazeBright,
    shadows: s.shadows,
    fxaa: s.fxaa,
    hdr: s.hdr,
    depthTestTerrain: s.depthTest,
    waterMask: s.waterMask,
    lightIntensity: s.intensity,
    sunHourUTC: s.hour,
    sunMonth: s.month,
    globeBrightness: s.globeBright,
    contrast: s.contrast,
    tintR: s.tintR,
    tintG: s.tintG,
    tintB: s.tintB,
    saturation: s.saturation,
    gamma: s.gamma,
    osmBuildingColor: { r: s.osmR, g: s.osmG, b: s.osmB },
    clouds: s.clouds,
    cloudCoverage: s.cloudCoverage,
    cloudAltitude: s.cloudAlt,
    bloom: s.bloom,
    bloomIntensity: s.bloomInt,
    ambientOcclusion: s.ao,
    aoIntensity: s.aoInt,
    sunAzimuth: s.sunAz,
    sunElevation: s.sunEl,
    sceneR: s.sceneR,
    sceneG: s.sceneG,
    sceneB: s.sceneB,
    sceneBrightness: s.sceneBright,
    sceneContrast: s.sceneContrast,
    sceneSaturation: s.sceneSat,
    sceneGamma: s.sceneGamma,
    msaaSamples: s.msaa,
    renderScale: s.renderScale,
    cameraFov: s.fov,
    osmBrightness: s.osmBrightness,
    osmShadowBrightness: s.osmShadowBright,
    osmShadowR: s.osmShadowR,
    osmShadowG: s.osmShadowG,
    osmShadowB: s.osmShadowB,
    vignette: s.vignette,
    vignetteIntensity: s.vignetteInt,
    vignetteSoftness: s.vignetteSoft,
  };
}
