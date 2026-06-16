# Dubai Tourism Intelligence

Browser-based tourism spend dashboard: a CesiumJS 3D geospatial viewer (Gaussian splat city scene) with a React analytics overlay.

## Stack

- **Client** — React 18 + TypeScript + Vite, Zustand, Recharts, Tailwind. CesiumJS loaded from the Sandcastle CDN in `index.html` (not npm).
- **Server** — Node 20 / Express, PostgreSQL + PostGIS, Redis (60s aggregation cache, fails open if Redis is down).

## Setup

```sh
npm run install:all          # root + server + client deps
copy .env.example .env       # fill in DATABASE_URL / REDIS_URL / Cesium vars
copy .env.example client\.env
copy .env.example server\.env
createdb dubai_tourism       # Postgres DB with PostGIS available
npm run seed                 # schema + venues + transactions + cache warm
npm run dev                  # server :3001 + client :5173
```

`VITE_CESIUM_TILESET_URL` and `VITE_CESIUM_ION_TOKEN` go in `client/.env`. Without them the app still runs — the camera parks over Dubai on the default globe and all overlay layers work.

Regenerate synthetic data (deterministic, seeded): `npm run generate:data`.

## API

| Endpoint | Returns |
| --- | --- |
| `GET /api/summary` | global KPIs (total spend, avg ticket, tx count, top nationality) |
| `GET /api/clusters` | `ClusterSummary[]` for Bur Dubai / Downtown / Marina |
| `GET /api/venues` | `AggregatedVenue[]`, `?cluster=` and `?sort_by=total_spend\|tx_count` |
| `GET /api/venue/:id` | full venue detail for the right panel |

All endpoints accept `nationality`, `category` (comma-separated), `hour_min`, `hour_max`. Each unique filter combination is cached in Redis for 60 seconds.

## Architecture notes

- **Interaction model**: the app opens at an aerial overview of Dubai with outlined polygons for the three areas (hover shows the name) and **no 3D tiles loaded**. Clicking an area flies the camera in and lazily streams that cluster's Cesium Ion tileset (Downtown/Bur Dubai share asset `4572582` "dubai extended area"; Marina is `4559039`). Venue markers, name labels, heatmap and spend columns render only inside an active cluster and follow the dashboard filters. The "Dubai" breadcrumb returns to the overview and hides the tiles.
- **Data flow**: filter pill → Zustand `filterStore` → `useSpendData` fetches all endpoints → `venueStore` → Cesium layers and panels re-render. Filter changes never reload the Cesium scene, only overlay primitives.
- **Heatmap**: the 50×50 spend-density grid is recomputed on every filter change and rendered through a red→orange→yellow→cyan→blue ramp onto a canvas draped as a single-tile imagery layer over the cluster extent (canvas-drape stands in for the CustomShader uniform-array approach and is visually equivalent over the splat scene).
- **Markers**: `BillboardCollection`, runtime canvas circle textures, radius 14–48px normalized over the current result set, color by top category.
- **Columns**: top-5 venues as cylinder entities, heights animated over 600ms via `CallbackProperty`, polyline base rings.
