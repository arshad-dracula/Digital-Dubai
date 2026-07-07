import { create } from "zustand";
import {
  type LightingSettings,
  type LightingViewKey,
  type ReferenceLightingConfig,
  getLightingDefaults,
  getLightingTransitionDuration,
  LIGHTING_CONFIG_VERSION,
  LIGHTING_STORAGE_KEY,
  LEGACY_LIGHTING_STORAGE_KEY,
  pickColorGrading,
  fromReferenceLighting,
  toReferenceLighting,
} from "../data/lighting_config";
import {
  applySceneLighting,
  cancelLightingTransition,
  getAppliedLightingSettings,
  transitionSceneLighting,
} from "../cesium/sceneLighting";

const VIEWS: LightingViewKey[] = ["globe", "aerial", "cluster"];

/** Load saved presets from localStorage; fall back to lighting_config.ts defaults. */
function buildInitialPresets(): Record<LightingViewKey, LightingSettings> {
  return Object.fromEntries(
    VIEWS.map((v) => [v, readStored(v) ?? getLightingDefaults(v)]),
  ) as Record<LightingViewKey, LightingSettings>;
}

function parseStored(raw: string, view: LightingViewKey): LightingSettings | null {
  const parsed = JSON.parse(raw) as ReferenceLightingConfig & LightingSettings;
  if (parsed.configVersion !== LIGHTING_CONFIG_VERSION) return null;
  const base = getLightingDefaults(view);
  if ("lightIntensity" in parsed || "globeBrightness" in parsed || "fogMinBrightness" in parsed) {
    return fromReferenceLighting(parsed, base);
  }
  return { ...base, ...parsed };
}

function persistPreset(view: LightingViewKey, settings: LightingSettings) {
  try {
    localStorage.setItem(
      LIGHTING_STORAGE_KEY[view],
      JSON.stringify(toReferenceLighting(settings)),
    );
  } catch {
    // ignore quota / private mode
  }
}

function readStored(view: LightingViewKey): LightingSettings | null {
  const keys = [
    LIGHTING_STORAGE_KEY[view],
    LEGACY_LIGHTING_STORAGE_KEY[view],
  ].filter(Boolean) as string[];

  for (const storageKey of keys) {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) continue;
      const settings = parseStored(raw, view);
      if (settings) return settings;
    } catch {
      // try next key
    }
  }
  return null;
}

interface LightingStore {
  presets: Record<LightingViewKey, LightingSettings>;
  editView: LightingViewKey;
  sceneView: LightingViewKey;
  copyInfo: string;
  cameraInfoOpen: boolean;
  _viewer: any;

  setViewer: (viewer: any) => void;
  setEditView: (view: LightingViewKey) => void;
  syncSceneView: (view: LightingViewKey, options?: { duration?: number; instant?: boolean }) => void;
  updatePreset: (partial: Partial<LightingSettings>, view?: LightingViewKey) => void;
  applySceneToViewer: () => void;
  saveToLocalStorage: (view?: LightingViewKey) => void;
  loadFromLocalStorage: (view?: LightingViewKey) => boolean;
  resetToDefaults: (view?: LightingViewKey) => void;
  copyConfig: (view?: LightingViewKey) => Promise<void>;
  copyColorGrading: (from: LightingViewKey, to: LightingViewKey) => void;
  setCameraInfoOpen: (open: boolean) => void;
}

export const useLightingStore = create<LightingStore>((set, get) => ({
  presets: buildInitialPresets(),
  editView: "globe",
  sceneView: "globe",
  copyInfo: "",
  cameraInfoOpen: false,
  _viewer: null,

  setViewer: (viewer) => set({ _viewer: viewer }),

  setEditView: (editView) => set({ editView }),

  syncSceneView: (sceneView, options) => {
    const { _viewer, presets, sceneView: prevView } = get();
    const to = presets[sceneView];

    if (!_viewer || _viewer.isDestroyed()) {
      set({ sceneView });
      return;
    }

    // Avoid restarting an in-flight or already-active preset for the same view.
    if (prevView === sceneView && !options?.instant) {
      return;
    }

    set({ sceneView });

    const duration = options?.instant
      ? 0
      : options?.duration ?? getLightingTransitionDuration(prevView, sceneView);

    const from =
      getAppliedLightingSettings() ??
      (prevView !== sceneView ? presets[prevView] : to);

    if (duration <= 0) {
      cancelLightingTransition();
      applySceneLighting(_viewer, to);
      return;
    }

    transitionSceneLighting(_viewer, from, to, duration);
  },

  updatePreset: (partial, view) => {
    const target = view ?? get().editView;
    const next = { ...get().presets[target], ...partial };
    set((s) => ({
      presets: { ...s.presets, [target]: next },
    }));
    persistPreset(target, next);
    if (target === get().sceneView) get().applySceneToViewer();
  },

  applySceneToViewer: () => {
    const { _viewer, presets, sceneView } = get();
    if (!_viewer) return;
    cancelLightingTransition();
    applySceneLighting(_viewer, presets[sceneView]);
  },

  saveToLocalStorage: (view) => {
    const key = view ?? get().editView;
    persistPreset(key, get().presets[key]);
  },

  loadFromLocalStorage: (view) => {
    const key = view ?? get().editView;
    const stored = readStored(key);
    if (!stored) return false;
    set((s) => ({
      presets: { ...s.presets, [key]: stored },
      editView: key,
    }));
    if (key === get().sceneView) get().applySceneToViewer();
    return true;
  },

  resetToDefaults: (view) => {
    const key = view ?? get().editView;
    localStorage.removeItem(LIGHTING_STORAGE_KEY[key]);
    const legacy = LEGACY_LIGHTING_STORAGE_KEY[key];
    if (legacy) localStorage.removeItem(legacy);
    set((s) => ({
      presets: { ...s.presets, [key]: getLightingDefaults(key) },
    }));
    if (key === get().sceneView) get().applySceneToViewer();
  },

  copyConfig: async (view) => {
    const key = view ?? get().editView;
    const settings = get().presets[key];
    const json = JSON.stringify(toReferenceLighting(settings), null, 2);
    set({ copyInfo: json });
    try {
      await navigator.clipboard.writeText(json);
    } catch {
      /* clipboard may be blocked */
    }
  },

  copyColorGrading: (from, to) => {
    if (from === to) return;
    const patch = pickColorGrading(get().presets[from]);
    const next = { ...get().presets[to], ...patch };
    set((s) => ({
      presets: { ...s.presets, [to]: next },
    }));
    persistPreset(to, next);
    if (to === get().sceneView) get().applySceneToViewer();
    set({
      copyInfo: `Copied color grading: ${from} → ${to}`,
    });
  },

  setCameraInfoOpen: (cameraInfoOpen) => set({ cameraInfoOpen }),
}));

/** Settings for the currently selected debug tab. */
export function useEditLightingSettings(): LightingSettings {
  return useLightingStore((s) => s.presets[s.editView]);
}
