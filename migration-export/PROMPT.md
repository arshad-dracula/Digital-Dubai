# Integrate Digital Dubai analytics overlay + landmark camera transition

I copied the `migration-export` bundle into this repo under `src/features/analytics/` and `public/images/clusters/`.

## Context

**This repo already has:**
- Its own 3D map, cluster definitions, and cluster/aerial/globe camera placements
- Real Estate dashboards and filters
- Its own UI design system

**Do NOT replace:** map engine, cluster cameras, globe entry, lighting, color grading, or styling.

**From the bundle, integrate:**
- Filters, charts, KPIs, side panels, scenario planner
- Landmark pin data + selection state
- Landmark camera transition only (`landmarkCamera/`)

---

## Tasks

### 1. Fix imports

All files live under `src/features/analytics/`. Update imports in:

- `components/layout/*.tsx` → stores, types, charts, data
- `components/charts/*.tsx` → types
- `hooks/useSpendData.ts` → stores, data, types
- `store/*.ts` → types

Use this repo's path aliases (e.g. `@/features/analytics/...`).

### 2. Landmark camera (`landmarkCamera/`)

```tsx
import { useLandmarkCameraTransition } from "@/features/analytics/landmarkCamera";
import { LANDMARK_CAMERA_SETTINGS } from "@/features/analytics/store/landmarkCameraSettings";

useLandmarkCameraTransition({
  viewer,                    // your Cesium/map viewer ref
  enabled: true,
  activeLandmark,            // { id, lng, lat, heightM } from data/landmarks.ts
  cameraOffset: LANDMARK_CAMERA_SETTINGS,
  onRestoreView: () => {
    // YOUR existing cluster camera — NOT from source repo
    yourFlyToCluster(activeCluster);
  },
});
```

- Pin or list click → `setActiveLandmark(landmark)` only; hook flies + orbits
- Close landmark panel → hook calls `onRestoreView` → your cluster fly

### 3. Analytics layer

- Register `filterStore`, `venueStore`, `scenarioStore`
- Rename `useSpendData.ts` → `usePropertyData.ts`; map API fields to RE schema
- Mount `BottomPanels` filter bar + charts in our dashboard layout (re-skin)
- Mount `TopBar` KPIs, cluster/landmark panels, scenario panel
- Filters must drive KPIs, charts, and pin visibility together
- Mock fallback when `/api/venues`, `/api/clusters`, `/api/summary` unavailable

### 4. Landmark pins on our map

- Use `data/landmarks.ts` for positions and categories
- Reimplement pins on our map layer (see `reference/LandmarkMarkers.tsx` for SVG/colors)
- Click → `setActiveLandmark` → hook handles camera

### 5. RE field mapping

| Source | Target (use our names) |
|--------|--------------------------|
| `total_spend` | transaction_value / listing_value |
| `tx_count` | transaction_count / listing_count |
| `category` | property_type |
| `nationality` | buyer_nationality |
| `card_scheme` | financing_type |

### 6. Explicit exclusions

- Do NOT import or add CLUSTER_CAMERA, CLUSTER_AREAS, CLUSTER_TILESETS, flyToDubaiEntry, flyToAerial, bootInSpace
- Do NOT import source lighting, debugStore cluster cameras, or source App.tsx
- Do NOT copy `reference/LandmarkMarkers.tsx` into production — use as reference only

---

## Acceptance criteria

- [ ] Filters update KPIs, charts, and visible pins
- [ ] Cluster select uses **our** cameras; landmark select uses `flyToLandmark` + orbit
- [ ] Closing landmark panel restores cluster view via **our** `flyToCluster`
- [ ] Scenario planner opens from cluster panel
- [ ] Panels use our UI theme, not source glass CSS
- [ ] No source cluster/camera placement constants in codebase

## First steps

1. Scan this repo: map viewer ref, existing stores, RE API types, dashboard layout
2. Fix imports in copied analytics files
3. Wire `useLandmarkCameraTransition` to `activeLandmark`
4. List every file created/modified
