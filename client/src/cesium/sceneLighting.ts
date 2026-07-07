import type { LightingSettings } from "../data/lighting_config";
import {
  easeInOutCubic,
  lerpLightingSettings,
} from "../data/lighting_config";
import { applyWorldTerrainWithWaterMask } from "./terrain";

let bloomStage: any = null;
let aoStage: any = null;
let vignetteStage: any = null;
let basemapTintStage: any = null;
let sceneGradeStage: any = null;
let activeSettings: LightingSettings | null = null;
let postRenderRemover: (() => void) | null = null;
let waterTickRemover: (() => void) | null = null;
let terrainEnsureToken = 0;

let transitionRaf = 0;
let transitionRunning = false;

function basemapTintMultipliers(settings: LightingSettings) {
  return {
    r: Math.max(0, 1 + settings.tintR / 100),
    g: Math.max(0, 1 + settings.tintG / 100),
    b: Math.max(0, 1 + settings.tintB / 100),
  };
}

function basemapTintIsNeutral(settings: LightingSettings): boolean {
  const { r, g, b } = basemapTintMultipliers(settings);
  return Math.abs(r - 1) < 0.001 && Math.abs(g - 1) < 0.001 && Math.abs(b - 1) < 0.001;
}

function makeSunLight(C: any, settings: LightingSettings) {
  const dubaiRef = C.Cartesian3.fromDegrees(55.27, 25.2, 0);
  const enuMat = C.Transforms.eastNorthUpToFixedFrame(dubaiRef);
  const az = C.Math.toRadians(settings.sunAz);
  const el = C.Math.toRadians(settings.sunEl);
  const enuDir = new C.Cartesian3(
    Math.cos(el) * Math.sin(az),
    Math.cos(el) * Math.cos(az),
    Math.sin(el),
  );
  const ecefToSun = new C.Cartesian3();
  C.Matrix4.multiplyByPointAsVector(enuMat, enuDir, ecefToSun);
  C.Cartesian3.normalize(ecefToSun, ecefToSun);
  const dir = C.Cartesian3.negate(ecefToSun, new C.Cartesian3());
  return new C.DirectionalLight({ direction: dir, intensity: settings.intensity });
}

function getTerrainProvider(viewer: any) {
  return viewer.scene?.terrain?.provider ?? viewer.terrainProvider;
}

function terrainHasWaterMask(viewer: any): boolean {
  const tp = getTerrainProvider(viewer);
  return tp?.hasWaterMask === true;
}

function applyGlobeWaterEffect(viewer: any, enabled: boolean) {
  const { globe } = viewer.scene;
  globe.showWaterEffect = enabled;
}

/** requestRenderMode + Infinity blocks clock-driven water animation. */
function syncWaterRenderMode(viewer: any, enabled: boolean) {
  if ("maximumRenderTimeChange" in viewer) {
    viewer.maximumRenderTimeChange = enabled ? 0 : Infinity;
  }
}

function syncWaterClock(viewer: any, enabled: boolean) {
  waterTickRemover?.();
  waterTickRemover = null;
  if (!enabled || viewer.isDestroyed()) return;

  const onTick = () => {
    if (!viewer.isDestroyed()) viewer.scene.requestRender();
  };
  viewer.clock.onTick.addEventListener(onTick);
  waterTickRemover = () => {
    if (!viewer.isDestroyed()) viewer.clock.onTick.removeEventListener(onTick);
  };
}

async function ensureWorldTerrainForWater(viewer: any, C: any): Promise<void> {
  if (terrainHasWaterMask(viewer)) return;
  await applyWorldTerrainWithWaterMask(viewer, C);
}

function syncWaterEffect(viewer: any, C: any, settings: LightingSettings) {
  configureWaterAnimation(viewer, C, settings);
  syncWaterRenderMode(viewer, settings.waterMask);
  syncWaterClock(viewer, settings.waterMask);
  applyGlobeWaterEffect(viewer, settings.waterMask);

  if (!settings.waterMask) return;

  const token = ++terrainEnsureToken;
  void ensureWorldTerrainForWater(viewer, C)
    .then(() => {
      if (viewer.isDestroyed() || token !== terrainEnsureToken || !activeSettings?.waterMask) return;
      applyGlobeWaterEffect(viewer, true);
      viewer.scene.requestRender();
    })
    .catch((err) => console.warn("World terrain water mask failed:", err));
}

function configureWaterAnimation(viewer: any, C: any, settings: LightingSettings) {
  const { clock } = viewer;
  if (settings.waterMask) {
    clock.shouldAnimate = true;
    clock.multiplier = 180;
    if (C.ClockStep) clock.clockStep = C.ClockStep.SYSTEM_CLOCK_MULTIPLIER;
    const year = new Date().getUTCFullYear();
    const date = new Date(Date.UTC(year, settings.month - 1, 15, settings.hour, 0, 0));
    try {
      clock.currentTime = C.JulianDate.fromDate(date);
    } catch {
      /* optional */
    }
  } else {
    clock.shouldAnimate = false;
    clock.multiplier = 1;
    const year = new Date().getUTCFullYear();
    const date = new Date(Date.UTC(year, settings.month - 1, 15, settings.hour, 0, 0));
    try {
      clock.currentTime = C.JulianDate.fromDate(date);
    } catch {
      /* optional */
    }
  }
  if (viewer.scene.sun) viewer.scene.sun.show = settings.atmosphere;
}

/** Apply basemap brightness / contrast / saturation / gamma to every imagery layer. */
export function applyImageryGrading(scene: any, settings: LightingSettings) {
  const C = window.Cesium;
  if (!C || scene.imageryLayers.length === 0) return;

  for (let i = 0; i < scene.imageryLayers.length; i++) {
    const layer = scene.imageryLayers.get(i);
    if (!layer) continue;
    layer.brightness = settings.globeBright;
    layer.contrast = settings.contrast;
    layer.saturation = settings.saturation;
    layer.gamma = settings.gamma;
  }
}

export function reapplyBasemapGrading(viewer: any, settings: LightingSettings) {
  if (!viewer || viewer.isDestroyed()) return;
  applyImageryGrading(viewer.scene, settings);
  applyBasemapRgbTint(viewer, window.Cesium, settings);
}

function applyBasemapRgbTint(viewer: any, C: any, settings: LightingSettings) {
  const stage = ensureBasemapTintStage(viewer.scene, C);
  if (!stage) return;

  const { r, g, b } = basemapTintMultipliers(settings);
  const enabled = !basemapTintIsNeutral(settings);
  stage.enabled = enabled;
  if (enabled) {
    stage.uniforms.u_tint = new C.Cartesian3(r, g, b);
  }
}

function applyImageryGradingWhenReady(scene: any, settings: LightingSettings) {
  const C = window.Cesium;
  applyImageryGrading(scene, settings);

  for (let i = 0; i < scene.imageryLayers.length; i++) {
    const layer = scene.imageryLayers.get(i);
    if (!layer?.imageryProvider) continue;
    const provider = layer.imageryProvider;
    if (provider.ready) continue;
    Promise.resolve(provider.readyPromise).then(() => {
      if (activeSettings) applyImageryGrading(scene, activeSettings);
    }).catch(() => {});
  }
}

/** Cesium can reset layer uniforms when tiles stream in — re-apply each frame. */
function ensureGradingPersistence(viewer: any) {
  if (postRenderRemover) return;
  const remove = viewer.scene.postRender.addEventListener(() => {
    if (!activeSettings || viewer.isDestroyed()) return;
    const { scene } = viewer;
    applyImageryGrading(scene, activeSettings);
    applyBasemapRgbTint(viewer, window.Cesium, activeSettings);
    const globe = scene.globe;
    if ("showWaterEffect" in globe) {
      globe.showWaterEffect = activeSettings.waterMask;
    }
    if (scene.skyAtmosphere) {
      scene.skyAtmosphere.hueShift = activeSettings.hazeHue;
      scene.skyAtmosphere.saturationShift = activeSettings.hazeSat;
      scene.skyAtmosphere.brightnessShift = activeSettings.hazeBright;
    }
  });
  postRenderRemover = () => {
    if (!viewer.isDestroyed()) remove();
    postRenderRemover = null;
  };
}

export function detachLightingPersistence(viewer: any) {
  cancelLightingTransition();
  postRenderRemover?.();
  postRenderRemover = null;
  waterTickRemover?.();
  waterTickRemover = null;
  terrainEnsureToken++;
  activeSettings = null;
}

/** Last settings applied to the viewer (mid-transition or settled). */
export function getAppliedLightingSettings(): LightingSettings | null {
  return activeSettings;
}

export function isLightingTransitioning(): boolean {
  return transitionRunning;
}

export function cancelLightingTransition() {
  if (transitionRaf) cancelAnimationFrame(transitionRaf);
  transitionRaf = 0;
  transitionRunning = false;
}

/** Cross-fade between two lighting presets over `durationMs`. */
export function transitionSceneLighting(
  viewer: any,
  from: LightingSettings,
  to: LightingSettings,
  durationMs: number,
  onComplete?: () => void,
) {
  if (!viewer || viewer.isDestroyed()) return;
  cancelLightingTransition();

  if (durationMs <= 0) {
    applySceneLighting(viewer, to);
    onComplete?.();
    return;
  }

  transitionRunning = true;
  const start = performance.now();

  const tick = (now: number) => {
    if (!viewer || viewer.isDestroyed()) {
      cancelLightingTransition();
      return;
    }
    const raw = Math.min(1, (now - start) / durationMs);
    const t = easeInOutCubic(raw);
    applySceneLighting(viewer, lerpLightingSettings(from, to, t));
    if (raw < 1) {
      transitionRaf = requestAnimationFrame(tick);
    } else {
      transitionRaf = 0;
      transitionRunning = false;
      applySceneLighting(viewer, to);
      onComplete?.();
    }
  };

  transitionRaf = requestAnimationFrame(tick);
}

function forEachTileset(viewer: any, C: any, fn: (ts: any) => void) {
  const { primitives } = viewer.scene;
  for (let i = 0; i < primitives.length; i++) {
    const p = primitives.get(i);
    if (p instanceof C.Cesium3DTileset) fn(p);
  }
}

function applyOsmTilesetStyle(viewer: any, C: any, settings: LightingSettings) {
  const { osmR, osmG, osmB, osmBrightness, osmShadowBright } = settings;
  forEachTileset(viewer, C, (tileset) => {
    try {
      // Never tint Ion Gaussian splat tilesets — cluster zone colours are separate.
      if (tileset._isClusterSplat) {
        tileset.style = undefined;
        if (tileset.imageBasedLighting) {
          tileset.imageBasedLighting.imageBasedLightingFactor = new C.Cartesian2(1, 1);
        }
        return;
      }
      // osmBrightness 0 = leave tilesets at default.
      if (osmBrightness <= 0) {
        tileset.style = undefined;
        if (tileset.imageBasedLighting) {
          tileset.imageBasedLighting.imageBasedLightingFactor = new C.Cartesian2(1, 1);
        }
        return;
      }
      const color = `color('rgb(${osmR},${osmG},${osmB})', ${osmBrightness})`;
      tileset.style = new C.Cesium3DTileStyle({ color });
      if (tileset.imageBasedLighting) {
        tileset.imageBasedLighting.imageBasedLightingFactor = new C.Cartesian2(
          osmBrightness,
          osmShadowBright,
        );
      }
    } catch {
      /* optional */
    }
  });
}

function ensureBloomStage(scene: any, C: any) {
  if (!bloomStage && C.PostProcessStageLibrary?.createBloomStage) {
    bloomStage = C.PostProcessStageLibrary.createBloomStage();
    scene.postProcessStages.add(bloomStage);
  }
  return bloomStage;
}

function ensureAoStage(scene: any, C: any) {
  if (!aoStage && C.PostProcessStageLibrary?.createAmbientOcclusionStage) {
    aoStage = C.PostProcessStageLibrary.createAmbientOcclusionStage();
    scene.postProcessStages.add(aoStage);
  }
  return aoStage;
}

function ensureVignetteStage(scene: any, C: any) {
  if (!vignetteStage) {
    vignetteStage = new C.PostProcessStage({
      name: "vignette",
      fragmentShader: `
        uniform sampler2D colorTexture;
        uniform float u_intensity;
        uniform float u_softness;
        in vec2 v_textureCoordinates;
        void main() {
          vec4 color = texture(colorTexture, v_textureCoordinates);
          // Corner-weighted falloff: 0 at center, 1 at screen edges/corners.
          vec2 p = abs(v_textureCoordinates - 0.5) * 2.0;
          float dist = max(p.x, p.y);
          float inner = clamp(1.0 - u_softness, 0.0, 0.98);
          float vignette = smoothstep(inner, 1.0, dist);
          color.rgb *= 1.0 - u_intensity * vignette;
          out_FragColor = color;
        }
      `,
      uniforms: { u_intensity: 0.25, u_softness: 0.35 },
    });
    scene.postProcessStages.add(vignetteStage);
  }
  return vignetteStage;
}

function ensureBasemapTintStage(scene: any, C: any) {
  if (!basemapTintStage) {
    basemapTintStage = new C.PostProcessStage({
      name: "basemapRgbTint",
      fragmentShader: `
        uniform sampler2D colorTexture;
        uniform vec3 u_tint;
        in vec2 v_textureCoordinates;
        void main() {
          vec4 color = texture(colorTexture, v_textureCoordinates);
          color.rgb *= u_tint;
          out_FragColor = color;
        }
      `,
      uniforms: {
        u_tint: new C.Cartesian3(1, 1, 1),
      },
    });
    scene.postProcessStages.add(basemapTintStage);
  }
  return basemapTintStage;
}

function ensureSceneGradeStage(scene: any, C: any) {
  if (!sceneGradeStage) {
    sceneGradeStage = new C.PostProcessStage({
      name: "sceneColorGrade",
      fragmentShader: `
        uniform sampler2D colorTexture;
        uniform float u_brightness;
        uniform float u_contrast;
        uniform float u_saturation;
        uniform float u_gamma;
        uniform vec3 u_tint;
        in vec2 v_textureCoordinates;
        void main() {
          vec4 color = texture(colorTexture, v_textureCoordinates);
          color.rgb += u_brightness;
          color.rgb = (color.rgb - 0.5) * u_contrast + 0.5;
          float luma = dot(color.rgb, vec3(0.299, 0.587, 0.114));
          color.rgb = mix(vec3(luma), color.rgb, u_saturation);
          color.rgb *= u_tint;
          color.rgb = pow(max(color.rgb, vec3(0.0)), vec3(1.0 / max(u_gamma, 0.001)));
          out_FragColor = color;
        }
      `,
      uniforms: {
        u_brightness: 0,
        u_contrast: 1,
        u_saturation: 1,
        u_gamma: 1,
        u_tint: new C.Cartesian3(1, 1, 1),
      },
    });
    scene.postProcessStages.add(sceneGradeStage);
  }
  return sceneGradeStage;
}

function applyPostProcessing(viewer: any, C: any, settings: LightingSettings) {
  const { scene } = viewer;
  const { postProcessStages } = scene;

  if (postProcessStages.fxaa) postProcessStages.fxaa.enabled = settings.fxaa;

  const bloom = ensureBloomStage(scene, C);
  if (bloom) {
    bloom.enabled = settings.bloom;
    if (bloom.uniforms) {
      if ("sigma" in bloom.uniforms) bloom.uniforms.sigma = 2 + settings.bloomInt * 4;
      if ("brightness" in bloom.uniforms) bloom.uniforms.brightness = settings.bloomInt;
    }
  }

  const ao = ensureAoStage(scene, C);
  if (ao) {
    ao.enabled = settings.ao;
    if (ao.uniforms?.intensity !== undefined) ao.uniforms.intensity = settings.aoInt;
  }

  const vignette = ensureVignetteStage(scene, C);
  if (vignette) {
    vignette.enabled = settings.vignette;
    vignette.uniforms.u_intensity = settings.vignetteInt;
    vignette.uniforms.u_softness = settings.vignetteSoft;
  }

  applyBasemapRgbTint(viewer, C, settings);

  const grade = ensureSceneGradeStage(scene, C);
  if (grade) {
    grade.enabled = true;
    grade.uniforms.u_brightness = settings.sceneBright;
    grade.uniforms.u_contrast = settings.sceneContrast;
    grade.uniforms.u_saturation = settings.sceneSat;
    grade.uniforms.u_gamma = Math.max(settings.sceneGamma, 0.001);
    const r = Math.max(0, 1 + settings.sceneR / 100);
    const g = Math.max(0, 1 + settings.sceneG / 100);
    const b = Math.max(0, 1 + settings.sceneB / 100);
    grade.uniforms.u_tint = new C.Cartesian3(r, g, b);
  }

  if ("highDynamicRange" in scene) scene.highDynamicRange = settings.hdr;
}

/** Apply all lighting / render settings to the Cesium viewer. */
export function applySceneLighting(viewer: any, settings: LightingSettings) {
  if (!viewer || viewer.isDestroyed()) return;
  const C = window.Cesium;
  const { scene } = viewer;
  const { globe } = scene;

  activeSettings = settings;
  ensureGradingPersistence(viewer);

  try {
    scene.backgroundColor = C.Color.fromCssColorString(settings.background);
    globe.enableLighting = settings.enableLighting;
    globe.showGroundAtmosphere = settings.groundAtmosphere;
    globe.depthTestAgainstTerrain = settings.depthTest;

    if (scene.skyAtmosphere) {
      scene.skyAtmosphere.show = settings.atmosphere;
      scene.skyAtmosphere.hueShift = settings.hazeHue;
      scene.skyAtmosphere.saturationShift = settings.hazeSat;
      scene.skyAtmosphere.brightnessShift = settings.hazeBright;
    }

    scene.fog.enabled = settings.fog;
    scene.fog.density = settings.fogDensity;
    scene.fog.minimumBrightness = settings.fogBright;

    try {
      scene.light = makeSunLight(C, settings);
    } catch {
      if (scene.light) scene.light.intensity = settings.intensity;
    }
    syncWaterEffect(viewer, C, settings);

    viewer.shadows = settings.shadows;

    try {
      if ("msaaSamples" in viewer) viewer.msaaSamples = settings.msaa;
      viewer.resolutionScale = settings.renderScale;
      viewer.useBrowserRecommendedResolution = false;
    } catch {
      /* optional */
    }

    if (viewer.camera?.frustum && "fov" in viewer.camera.frustum) {
      viewer.camera.frustum.fov = C.Math.toRadians(settings.fov);
    }

    applyImageryGradingWhenReady(scene, settings);
    applyOsmTilesetStyle(viewer, C, settings);
    applyPostProcessing(viewer, C, settings);

    scene.requestRender?.();
  } catch (e) {
    console.warn("applySceneLighting failed:", e);
  }
}

/** Re-apply animated water from the active lighting preset (debug toggle). */
export function reapplyWaterEffect(viewer: any) {
  if (!viewer || viewer.isDestroyed() || !activeSettings) return;
  syncWaterEffect(viewer, window.Cesium, activeSettings);
}

export function getCloudLightingParams(settings: LightingSettings) {
  return {
    enabled: settings.clouds,
    coverage: settings.cloudCoverage / 100,
    altitude: settings.cloudAlt,
  };
}
