# Port Digital Dubai analytics into this repo (vanilla JavaScript)

## Context

I copied the `migration-export` folder from **Digital Dubai Data Visualization** into this repo.

That bundle contains two kinds of material:

1. **TypeScript + React** (`src/features/analytics/*.tsx`, Zustand stores, Recharts) — **do not import or mount these**. This project is **vanilla JavaScript** with no `src/` tree, no React, no TypeScript.
2. **Portable logic + data** — use as reference and port into our existing JS modules, plus one drop-in file: `vanilla-js/landmarkCamera.js`.

**This repo already has:** its own 3D map (Cesium), cluster definitions, cluster/aerial/globe camera placements, Real Estate filters/dashboards, and UI.

**Do NOT replace or import from the bundle:** Cesium viewer setup, cluster cameras, globe/aerial fly paths, lighting, styling, or any `.tsx` / `.ts` React components.

**DO port:** filter logic, data aggregation, landmark pin data, dashboard update pipeline, and **landmark camera transition only** (fly to property on select, orbit, fly back to cluster on close using **our** `flyToCluster`).

---

## Step 0 — Scan this repo first

Before writing code, locate and report:

- Where `window.viewer` (or the Cesium viewer) is created
- Our existing `flyToCluster` (or equivalent) for cluster selection
- Our RE filter UI and how it updates dashboards
- How properties/landmarks are selected today (pin click, list, etc.)
- Our folder layout for JS files (e.g. `js/`, `assets/js/`, root scripts)

Then implement using **our paths and patterns**, not React/TS paths from the bundle.

---

## 1. Drop-in — landmark camera (vanilla JS)

Copy if missing:

```
migration-export/vanilla-js/landmarkCamera.js  →  js/landmarkCamera.js
```

Exports: `flyToLandmark`, `handleLandmarkSelectionChange`, `clearLandmarkOrbitPivot`, `LANDMARK_CAMERA_DEFAULTS`.

Wire when user selects a landmark (map pin or list row):

```js
import { handleLandmarkSelectionChange, LANDMARK_CAMERA_DEFAULTS } from './js/landmarkCamera.js';

let prevLandmark = null;

function setActiveLandmark(landmark) {
  handleLandmarkSelectionChange({
    viewer: window.viewer,
    enabled: true,
    prevLandmark,
    nextLandmark: landmark,   // { id, lng, lat, heightM }
    cameraOffset: LANDMARK_CAMERA_DEFAULTS,
    onRestoreView: () => flyToCluster(activeCluster),  // OUR existing function
  });
  prevLandmark = landmark;
  activeLandmark = landmark;
  updateLandmarkPanel(landmark);  // our existing RE UI
}

function clearActiveLandmark() {
  handleLandmarkSelectionChange({
    viewer: window.viewer,
    enabled: true,
    prevLandmark: activeLandmark,
    nextLandmark: null,
    onRestoreView: () => flyToCluster(activeCluster),
  });
  prevLandmark = null;
  activeLandmark = null;
}
```

Do **not** import cluster camera constants or globe/aerial fly from the bundle.

---

## 2. Data — convert TS → JS (reference files in bundle)

| Bundle file | Port to |
|-------------|---------|
| `data/landmarks.ts` | `data/landmarks.js` or `.json` — id, name, lng, lat, heightM, cluster, categories |
| `data/mockData.ts` | Functions only: `applyFilters`, `temporalFraction`, `getMockClusters`, `getMockSummary` |
| `data/reviews.ts` | JS/JSON for detail panel reviews |
| `data/predict.ts` | Scenario planner math (optional) |
| `data/metro.ts` | Metro layer metadata (optional) |

Map spend fields to our RE schema:

| Source | Our field |
|--------|-----------|
| total_spend | transaction_value / listing_value |
| tx_count | transaction_count |
| category | property_type |
| nationality | buyer_nationality |

---

## 3. Filters + analytics — port logic into our state (not Zustand/React)

From `store/filterStore.ts`, add to our existing app state:

- `filters`: nationalities[], categories[], schemes[], hour_min, hour_max, date_start/end, day_mode
- `filtersToQuery(filters)` for API URLs
- select-all / clear-all per dimension

From `hooks/useSpendData.ts`, implement as plain async:

```js
async function loadAnalyticsData(filters) {
  const qs = filtersToQuery(filters);
  try {
    const [venues, clusters, summary] = await Promise.all([
      fetch(`/api/venues?${qs}`).then(r => r.json()),
      fetch(`/api/clusters?${qs}`).then(r => r.json()),
      fetch(`/api/summary?${qs}`).then(r => r.json()),
    ]);
    return { venues, clusters, summary };
  } catch {
    return mockFallback(filters);
  }
}
```

On filter change → `loadAnalyticsData` → call **our existing** functions that update RE KPIs, charts, and pin visibility. Do not add Recharts or React panels.

Reference for chart/filter UI behavior (do not copy JSX): `components/layout/BottomPanels.tsx`, `TopBar.tsx`, `ClusterPanel.tsx`, `LandmarkPanel.tsx`.

Pin visuals reference only: `reference/LandmarkMarkers.tsx`.

---

## 4. Explicit exclusions

- No `components/layout/*.tsx` or `components/charts/*.tsx` imports
- No `useLandmarkCameraTransition.ts` — use `landmarkCamera.js`
- No Zustand/React unless this repo already uses them
- No CLUSTER_CAMERA, CLUSTER_AREAS, flyToDubaiEntry, flyToAerial, bootInSpace from source
- No lighting or debug camera panels from source

---

## 5. Tasks

1. Scan repo and list integration points (viewer, flyToCluster, filters, dashboards, landmark selection).
2. Add `js/landmarkCamera.js` and wire `setActiveLandmark` / `clearActiveLandmark`.
3. Convert `data/landmarks.ts` → JS/JSON; wire map pins to `setActiveLandmark`.
4. Port `applyFilters`, `filtersToQuery`, `loadAnalyticsData` into our JS modules.
5. Connect filters → data reload → **our** RE dashboard/chart update functions.
6. Leave our cluster/globe/aerial camera behavior unchanged.

---

## 6. Acceptance criteria

- [ ] Landmark select: camera flies in + orbit (`landmarkCamera.js`)
- [ ] Landmark panel close: restores cluster view via **our** `flyToCluster`
- [ ] Filters update **our** RE dashboards and visible pins
- [ ] No new React, TypeScript, or `.tsx` files
- [ ] No source cluster/aerial/globe camera constants added

List every file created or modified when done.
