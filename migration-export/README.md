# Digital Dubai — Analytics migration bundle

Copy this folder into your target repo. **Pick the track that matches your stack:**

| Target stack | Read | Prompt to paste in Cursor |
|--------------|------|---------------------------|
| **React + TypeScript** | `README-react.md` (this file) | `PROMPT.md` |
| **Vanilla JavaScript** (no React/TS) | `vanilla-js/README.md` | **`PROMPT-vanilla-js.md`** |

---

## React + TypeScript install

### 1. Merge into target repo root

```
migration-export/src/     →  YOUR_REPO/src/
migration-export/public/  →  YOUR_REPO/public/
```

Result in target repo:

```
src/features/analytics/
  landmarkCamera/          ← landmark fly + orbit (copy as-is)
  store/
  hooks/
  data/
  types/
  components/charts/
  components/layout/
  reference/               ← LandmarkMarkers.tsx (pin UI reference only)

public/images/clusters/
  downtown-dubai.jpg
  dubai-marina.jpg
```

### 2. Paste PROMPT.md into Cursor in the target repo

Open `PROMPT.md` in this folder and paste it into a new agent chat there.

---

## Vanilla JavaScript install

**Do not merge `src/features/analytics/` as React components.**

1. Copy `vanilla-js/landmarkCamera.js` → your `js/` folder
2. Use `data/*.ts` files as **reference** — convert landmarks + filter logic to plain JS
3. Paste **`PROMPT-vanilla-js.md`** into Cursor in the target repo

See `vanilla-js/README.md` for wiring example.

---

## What's included (32 files)

| Path | Description |
|------|-------------|
| `landmarkCamera/*` | `flyToLandmark`, orbit pivot, React hook |
| `store/filterStore.ts` | Filter state + query string |
| `store/venueStore.ts` | Cluster / landmark selection |
| `store/scenarioStore.ts` | Scenario planner panel |
| `store/landmarkCameraSettings.ts` | Default pitch/heading/distance |
| `hooks/useSpendData.ts` | API + mock fallback |
| `data/*` | landmarks, mockData, reviews, predict, metro |
| `types/index.ts` | Analytics types only (no Cesium cameras) |
| `components/charts/*` | Donut, bars, area charts |
| `components/layout/*` | Filters, KPIs, panels |
| `reference/LandmarkMarkers.tsx` | Pin rendering reference — do not import directly |
| `public/images/clusters/*` | Cluster panel hero images |

## What's NOT included (stay in source repo)

- Cesium viewer, camera placements, cluster zone fly paths
- Lighting, terrain, debug camera panel
- `App.tsx`, `index.css`, glass UI theme

## After copy — fix imports

Copied layout files still import from source paths like:

- `../../store/venueStore` → should work if under `src/features/analytics/`
- `../../types` → update to `../../types` or `@/features/analytics/types`

The target-repo agent (via `PROMPT.md`) should:

1. Fix all import paths to match target aliases
2. Re-skin layout components to target UI
3. Wire `useLandmarkCameraTransition` with **your** `flyToCluster` on restore
4. Rename spend fields to Real Estate metrics

## Landmark camera quick wire

```tsx
import { useLandmarkCameraTransition } from "@/features/analytics/landmarkCamera";
import { LANDMARK_CAMERA_SETTINGS } from "@/features/analytics/store/landmarkCameraSettings";

useLandmarkCameraTransition({
  viewer,
  enabled: true,
  activeLandmark,
  cameraOffset: LANDMARK_CAMERA_SETTINGS,
  onRestoreView: () => yourFlyToCluster(activeCluster),
});
```
