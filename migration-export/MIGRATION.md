# Portable bundle — analytics overlay + landmark camera

Copy files from **this folder** and the paths listed below into your target Real Estate repo.
Do **not** copy Cesium viewer, cluster cameras, globe/aerial placements, lighting, or UI styling.

---

## Part A — Landmark camera transition (copy as-is)

Copy the entire folder:

```
SOURCE: client/src/portable/landmarkCamera/
TARGET: src/features/analytics/landmarkCamera/   (or src/map/landmarkCamera/)
```

| File | Purpose |
|------|---------|
| `types.ts` | `LandmarkCameraTarget`, `LandmarkCameraOffset` |
| `defaults.ts` | pitch -30°, heading 20°, distFactor 5, duration 1.8s |
| `flyToLandmark.ts` | `flyToBoundingSphere` + orbit lock |
| `orbitPivot.ts` | `setLandmarkOrbitPivot`, `clearLandmarkOrbitPivot` |
| `landmarkHeight.ts` | Roof height / pin altitude sampling (Cesium) |
| `useLandmarkCameraTransition.ts` | React hook — wire to `activeLandmark` |
| `index.ts` | Barrel export |

**Requires:** `window.Cesium` on the page (same as source app).

**Wire in target repo:**

```tsx
import { useLandmarkCameraTransition } from "@/features/analytics/landmarkCamera";

useLandmarkCameraTransition({
  viewer,
  enabled: true,
  activeLandmark, // { id, lng, lat, heightM }
  cameraOffset: { pitchDeg, headingDeg, distFactor },
  onRestoreView: () => yourExistingFlyToCluster(activeCluster),
});
```

`onRestoreView` must call **your** cluster camera — do not import source `CLUSTER_CAMERA`.

---

## Part B — Analytics dashboards & filters

```
SOURCE → TARGET (adjust import paths)

client/src/store/filterStore.ts
  → src/features/analytics/store/filterStore.ts

client/src/store/venueStore.ts
  → src/features/analytics/store/venueStore.ts
  (drop phase/globe/appReady if target has no globe entry)

client/src/store/scenarioStore.ts
  → src/features/analytics/store/scenarioStore.ts

client/src/hooks/useSpendData.ts
  → src/features/analytics/hooks/usePropertyData.ts  (rename + RE API fields)

client/src/data/mockData.ts
  → src/features/analytics/data/mockData.ts

client/src/data/landmarks.ts
  → src/features/analytics/data/landmarks.ts

client/src/data/reviews.ts
  → src/features/analytics/data/reviews.ts

client/src/data/predict.ts
  → src/features/analytics/data/predict.ts

client/src/data/metro.ts
  → src/features/analytics/data/metro.ts  (optional)

client/src/types/index.ts  (extract analytics types only — no CLUSTER_CAMERA, CLUSTER_TILESETS, CLUSTER_AREAS)
  → src/features/analytics/types/index.ts

client/src/components/charts/*.tsx
  → src/features/analytics/components/charts/

client/src/components/layout/BottomPanels.tsx
  → src/features/analytics/components/BottomPanels.tsx  (re-skin to target UI)

client/src/components/layout/TopBar.tsx
  → src/features/analytics/components/TopBar.tsx

client/src/components/layout/ClusterPanel.tsx
  → src/features/analytics/components/ClusterPanel.tsx

client/src/components/layout/LandmarkPanel.tsx
  → src/features/analytics/components/LandmarkPanel.tsx

client/src/components/layout/LandmarkListPanel.tsx
  → src/features/analytics/components/LandmarkListPanel.tsx

client/src/components/layout/ScenarioPanel.tsx
  → src/features/analytics/components/ScenarioPanel.tsx

client/src/components/layout/ClusterTooltip.tsx
  → src/features/analytics/components/ClusterTooltip.tsx

client/src/components/layout/RangeCalendar.tsx
  → src/features/analytics/components/RangeCalendar.tsx

client/src/components/layout/FilterRail.tsx
  → src/features/analytics/components/FilterRail.tsx  (if used)

client/src/components/layout/LayerIcons.tsx
  → src/features/analytics/components/LayerIcons.tsx  (optional layer toggles)

client/public/images/clusters/*.jpg
  → public/images/clusters/  (optional panel hero images)
```

---

## Part C — Landmark pin rendering (reference only — reimplement on target map)

Do **not** copy `LandmarkMarkers.tsx` wholesale. Reimplement pins on your map using:

- `data/landmarks.ts` for positions + categories
- `venueStore.setActiveLandmark` on click
- `useLandmarkCameraTransition` for camera (Part A)
- Your existing pin/marker layer

Reference for pin visuals: `client/src/components/cesium/LandmarkMarkers.tsx` (billboard SVG, filter by category).

---

## Part D — Do NOT copy

```
client/src/cesium/*                    (except read landmarkHeight re-export)
client/src/components/cesium/*       (except LandmarkMarkers as reference)
client/src/hooks/useCesiumViewer.ts
client/src/store/lightingStore.ts
client/src/store/debugStore.ts         (except landmark offset fields — see Part E)
client/src/data/lighting_config.ts
client/src/index.css
client/src/App.tsx
types/index.ts → CLUSTER_CAMERA, CLUSTER_AREAS, DUBAI_OVERVIEW, CLUSTER_TILESETS
```

---

## Part E — Debug tunables (optional)

If target repo has a debug panel, port **only these fields** from `debugStore.ts`:

```ts
landmarkPitchDeg: -30
landmarkHeadingDeg: 20
landmarkDistFactor: 5
setLandmarkCamOffset({ landmarkPitchDeg, landmarkHeadingDeg, landmarkDistFactor })
```

Pass them into `useLandmarkCameraTransition({ cameraOffset: { ... } })`.

---

## Domain rename (spend → Real Estate)

| Source field | Suggested RE field |
|--------------|-------------------|
| `total_spend` | `transaction_value` / `listing_value` |
| `tx_count` | `transaction_count` / `listing_count` |
| `category` | `property_type` |
| `nationality` | `buyer_nationality` |
| `card_scheme` | `financing_type` |

Keep the same pipeline: `filterStore` → data hook → `venueStore` → panels/charts.

---

## Prompt for target repo

Paste the block below into a new chat in the **target** repository (attach or paste the copied files).

```
# Integrate Digital Dubai analytics overlay + landmark camera transition

## Context
I copied files from "Digital Dubai Data Visualization" into this repo under
`src/features/analytics/` (see MIGRATION.md in landmarkCamera folder).

THIS repo already has:
- Its own 3D map, cluster definitions, and cluster/aerial/globe camera placements
- Real Estate dashboards and filters (replace spend metrics with our RE fields)
- Its own UI design system

Do NOT replace our map engine, cluster cameras, globe entry, lighting, or styling.

## Tasks

### 1. Landmark camera (portable/landmarkCamera)
- Import `useLandmarkCameraTransition` where landmark selection is handled
- On pin or list click: `setActiveLandmark(landmark)` only — hook performs fly
- `onRestoreView`: call OUR existing `flyToCluster(activeCluster)` when panel closes
- Optional debug sliders: pitch (-30), heading (20), dist factor (5)
- Requires Cesium viewer ref passed to hook

### 2. Analytics layer
- Wire `filterStore` + `venueStore` + data hook (mock fallback to `/api/venues`, `/api/clusters`, `/api/summary`)
- Mount filter bar + charts (BottomPanels logic) in our dashboard layout — re-skin, no glass CSS from source
- TopBar KPIs scoped to activeCluster
- Side panels: ClusterPanel, LandmarkListPanel, LandmarkPanel, ScenarioPanel
- Filters drive KPIs, charts, and pin visibility together

### 3. Landmark pins on our map
- Render from `data/landmarks.ts` (lng, lat, category color)
- Click → setActiveLandmark → hook flies camera
- Multi-category filter: venue matches if ANY category selected

### 4. Explicit exclusions
- Do NOT import CLUSTER_CAMERA, CLUSTER_AREAS, flyToDubaiEntry, bootInSpace, flyToAerial from source
- Do NOT import lighting, debugStore cluster cameras, or source App.tsx shell
- Do NOT change our cluster selection / zone fly behavior

## RE field mapping
Rename spend types to our existing RE schema (listings, transactions, property types).
Keep filter → aggregate → chart pipeline identical.

## Acceptance criteria
- [ ] Filters update charts + KPIs + visible pins
- [ ] Cluster select uses OUR cameras; landmark select uses flyToLandmark + orbit
- [ ] Closing landmark panel restores cluster view via OUR flyToCluster
- [ ] Scenario planner opens from cluster panel
- [ ] No source cluster/camera placement constants in codebase
- [ ] All panels use our UI components / theme

## First steps
1. Scan this repo for map viewer ref, existing venue/cluster stores, RE API types
2. Register analytics stores without conflicting with existing state
3. Wire useLandmarkCameraTransition to activeLandmark
4. List every file created/modified
```
