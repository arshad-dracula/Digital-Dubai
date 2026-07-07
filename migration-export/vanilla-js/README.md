# Vanilla JS track

Use this folder if the **target repo is plain JavaScript** (no React, no TypeScript, no `src/features/`).

## Drop-in (copy as-is)

```
vanilla-js/landmarkCamera.js  →  YOUR_REPO/js/landmarkCamera.js  (or assets/js/)
```

Wire when user selects a landmark:

```js
import { handleLandmarkSelectionChange, LANDMARK_CAMERA_DEFAULTS } from './landmarkCamera.js';

let prevLandmark = null;

function onActiveLandmarkChanged(nextLandmark) {
  handleLandmarkSelectionChange({
    viewer: window.viewer,
    enabled: true,
    prevLandmark,
    nextLandmark,
    cameraOffset: LANDMARK_CAMERA_DEFAULTS,
    onRestoreView: () => yourExistingFlyToCluster(activeCluster),
  });
  prevLandmark = nextLandmark;
}
```

## Reference only (port logic, do not import .tsx)

| TypeScript bundle | What to port manually |
|-------------------|------------------------|
| `data/landmarks.js` | Copy as JSON or convert `.ts` → `.js` (strip types) |
| `data/mockData.ts` | Port `applyFilters`, `temporalFraction`, `getMockClusters` |
| `store/filterStore.ts` | Plain object + functions on `window.appState` or your state module |
| `components/layout/*.tsx` | **Do not copy** — rebuild UI in your HTML/DOM/chart library |
| `components/charts/*.tsx` | Rebuild charts with your existing chart code |
| `reference/LandmarkMarkers.tsx` | Pin SVG/colors reference only |

## Paste in target repo

Use **`PROMPT-vanilla-js.md`** (parent folder), not `PROMPT.md`.
