# Digital Dubai — Data Visualization

A browser-based 3D data-visualization dashboard for Dubai: a CesiumJS digital-twin
(Gaussian-splat city scene over Cesium World Terrain) with a React analytics overlay
that breaks credit-card spend down **per cluster** (Downtown Dubai, Dubai Marina, Bur Dubai).

## Experience

- **Globe → Aerial → Cluster.** A cinematic globe-entry scene with a pulsing Dubai
  marker flies the camera into an aerial overview. Outlined cluster zones show a hover
  tooltip (total spend · top category · top nationality); clicking one flies in and
  streams that cluster's Cesium Ion 3D tileset.
- **Per-cluster insight.** Selecting a cluster reveals page-centered KPIs, a searchable
  venue list (left), a cluster/landmark detail panel (right), and compact analytics
  charts — By Nationality, By Category, Consumption (hourly + weekday/weekend) — all
  scoped to that cluster.
- **Landmarks.** Category-icon map pins (multi-category aware — e.g. The Dubai Mall is
  shopping + dining + attractions + entertainment). Clicking a pin _or_ a list row zooms
  to it and opens a detail panel with payment/wallet/nationality breakdowns and paginated
  user reviews.
- **Filters drive everything.** A centered filter bar (Nationality, Category, Payment,
  Date range, Hours) with select-all / clear-all updates the KPIs, charts, pins and list
  together. The charts hide while a filter is open and the whole bottom section collapses
  via an arrow handle.
- **Theming.** Dark teal/Poppins glass UI. The Debug menu (top-right) exposes a live UI
  transparency slider and layout presets (Split / Mirror / Focus), plus camera and
  lighting tuning.

## Stack

- **Client** — React 18 + TypeScript + Vite, Zustand (state), Recharts (charts),
  Tailwind. CesiumJS is loaded from the Sandcastle CDN in `index.html` (not npm).
- **Server** (optional) — Node 20 / Express + PostgreSQL/PostGIS + Redis. The client
  proxies `/api/*` to it, but **falls back to deterministic mock data** when the API is
  unavailable, so the dashboard is fully functional client-only.

## Run the client

```sh
cd client
npm install
npm run dev          # http://localhost:5173
```

Optional Cesium Ion config in `client/.env`:

```
VITE_CESIUM_ION_TOKEN=...     # enables World Terrain + Ion imagery + 3D tilesets
VITE_CESIUM_TILESET_URL=...   # extra splat tileset (optional)
```

Without a token the app still runs on the default globe with all overlay layers working.
To run the full stack (server + client) see the scripts in the root `package.json`.

## Map look

Lighting/terrain/water are ported from the `Dubai-RE-Digital-Twin` reference: World
Terrain with water mask + vertex normals, a directional-sun light, fog/ground-atmosphere,
and a balanced imagery color-grade that swaps between a neutral globe preset and a warmer
city preset on the fly-in.

## Project layout

```
client/src/
  cesium/cameraControl.ts        orbit pivot, pan, cinematic flights, lighting presets
  components/cesium/             viewer, globe entry, area outlines, landmark pins, heatmap, debug
  components/layout/             TopBar, Breadcrumb, BottomPanels (filters + charts),
                                 LandmarkListPanel, ClusterPanel, LandmarkPanel, ClusterTooltip
  store/                         venueStore, filterStore, uiStore, debugStore (Zustand)
  data/                          landmarks, reviews, mock data + temporal model
```
