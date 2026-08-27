# Digital Dubai — Data Visualization

A React analytics dashboard for Dubai tourism spend intelligence, designed to embed in
**Unreal Engine 5** via a **Web Browser / WebView** widget. The 3D city scene lives in UE;
this app provides the glass UI overlay (KPIs, filters, charts, cluster/landmark panels).

## Experience

- **Aerial view** — city-wide KPIs, filters, and analytics charts.
- **Cluster view** — scoped to Downtown Dubai or Dubai Marina: venue list, cluster panel,
  nationality/category/consumption charts.
- **Landmark view** — detail panel for a single POI (payments, wallet, nationality, reviews).
- **Filters** — nationality, category, payment scheme, date range, hours; all panels update
  together.
- **Scenario planner** — what-if projection panel per cluster (optional).

## Stack

- **Client** — React 18 + TypeScript + Vite, Zustand, Recharts, Tailwind.
- **Server** (optional) — Node/Express + PostgreSQL. Client falls back to mock data when
  `/api` is unavailable.

## Run the client

```sh
cd client
npm install
npm run dev          # optional — local dev with hot reload (uses API if server running)
npm run build        # produces standalone offline HTML (see below)
```

### Standalone offline HTML (no server)

After `npm run build`, open this file directly — no dev server, no internet, no backend:

```
client/standalone/DigitalDubaiDashboard.html
```

It is a **single self-contained HTML file** (all JS, CSS, and assets inlined). Use it in UE5:

1. Copy `DigitalDubaiDashboard.html` into your UE project content folder (or reference by absolute path).
2. Set the **Web Browser** widget **Initial URL** to that file path, e.g.  
   `file:///C:/YourProject/Content/UI/DigitalDubaiDashboard.html`

The production build always uses bundled mock data so the dashboard works offline every time.
For dev with a live API, run `npm run dev` and set `VITE_USE_API=true` before building.

---

## UE5 integration

### Unreal → Web (Execute Javascript)

Call these on the Web Browser widget to change the dashboard:

```javascript
// Aerial / city-wide dashboard
window.DigitalDubaiDashboard.setAerialView()

// Cluster dashboard
window.DigitalDubaiDashboard.setClusterView('Downtown Dubai')
window.DigitalDubaiDashboard.setClusterView('Dubai Marina')

// Landmark dashboard (tag = landmark id or display name)
window.DigitalDubaiDashboard.setLandmarkView('burj-khalifa')
window.DigitalDubaiDashboard.setLandmarkView('Burj Khalifa')

// Query current state
window.DigitalDubaiDashboard.getState()
// → { view: 'aerial'|'cluster'|'landmark', cluster, landmarkId, landmarkName, tag }

// Discover tags & events at runtime
window.DigitalDubaiDashboard.listClusterTags()
window.DigitalDubaiDashboard.listLandmarkTags()
window.DigitalDubaiDashboard.getBindEventCatalog()
window.DigitalDubaiDashboard.listBindEvents()

// Filters, layers & top-bar panels
window.DigitalDubaiDashboard.setLayerEnabled('heatmap', true)   // heatmap|columns|flags|metro|bars3d
window.DigitalDubaiDashboard.toggleFilterPanel()
window.DigitalDubaiDashboard.toggleLayersPanel()
window.DigitalDubaiDashboard.clearFilters()
window.DigitalDubaiDashboard.setLayout('mirror')                // default|mirror|focus

// Scenario ("what-if") planner — requires a cluster to already be active
window.DigitalDubaiDashboard.setScenarioOpen(true)
window.DigitalDubaiDashboard.setScenarioSector('Restaurants')
window.DigitalDubaiDashboard.setScenarioCount(5)
window.DigitalDubaiDashboard.setScenarioMonths(6)
window.DigitalDubaiDashboard.setScenarioPlaying(true)
```

**postMessage** (alternative host):

```javascript
{ "cmd": "setAerialView" }
{ "cmd": "setClusterView", "tag": "Downtown Dubai" }
{ "cmd": "setLandmarkView", "tag": "conrad-dubai" }
```

### Web → Unreal (bind events)

Every user action — navigation, filters, layer toggles, top-bar panels, and the
scenario planner — broadcasts to Unreal, whether it came from a UE command **or**
an in-widget UI click. The widget subscribes directly to its state stores
(`ue5Bridge.ts` for navigation, `actionBridge.ts` for everything else), so no
button needs to be instrumented individually. It broadcasts events to Unreal via:

- `window.ue.interface.broadcast(eventName, jsonPayload)` (UE Web Browser plugin)
- `window.ue.interface.call(eventName, jsonPayload)` (alternate binding)
- `window.chrome.webview.postMessage({ event, ...state })` (WebView2 hosts)

**Payload** (JSON string) for every event:

```json
{
  "view": "cluster",
  "cluster": "Downtown Dubai",
  "landmarkId": null,
  "landmarkName": null,
  "tag": "Downtown Dubai"
}
```

Register JS listeners in the page:

```javascript
window.DigitalDubaiDashboard.onViewChanged((state) => { /* ... */ })
window.DigitalDubaiDashboard.onAerialView((state) => { /* ... */ })
window.DigitalDubaiDashboard.onClusterView((state) => { /* ... */ })
window.DigitalDubaiDashboard.onLandmarkView((state) => { /* ... */ })
```

---

## UE5 bind events (full catalog)

Bind Blueprint events to these names in your UE Web Browser bridge.

### Global

| Bind event | When fired |
|------------|------------|
| `OnDashboardViewChanged` | Any navigation — aerial, cluster, or landmark (UI or UE) |

### Aerial view

| Bind event | When fired |
|------------|------------|
| `OnDashboardAerialView` | Dashboard switched to city-wide / aerial view |
| `OnDashboardView_Aerial` | Same as above (alias for Blueprint routing) |

**UE command:** `setAerialView()`

### Cluster view (generic + per cluster)

| Bind event | Cluster tag | UE `setClusterView(tag)` |
|------------|-------------|--------------------------|
| `OnDashboardClusterView` | *(any cluster)* | — |
| `OnDashboardCluster_Downtown_Dubai` | `Downtown Dubai` | `setClusterView('Downtown Dubai')` |
| `OnDashboardCluster_Dubai_Marina` | `Dubai Marina` | `setClusterView('Dubai Marina')` |

When a **landmark** is selected, the matching cluster event is **also** fired
(e.g. `OnDashboardCluster_Downtown_Dubai` alongside `OnDashboardLandmark_burj_khalifa`).

### Landmark view (generic + per landmark)

| Bind event | Landmark tag (id) | Display name | Cluster |
|------------|-----------------|--------------|---------|
| `OnDashboardLandmarkView` | *(any landmark)* | — | — |
| `OnDashboardLandmark_burj_khalifa` | `burj-khalifa` | Burj Khalifa | Downtown Dubai |
| `OnDashboardLandmark_dubai_mall` | `dubai-mall` | The Dubai Mall | Downtown Dubai |
| `OnDashboardLandmark_dubai_fountain` | `dubai-fountain` | Dubai Fountain | Downtown Dubai |
| `OnDashboardLandmark_address_downtown` | `address-downtown` | Address Downtown | Downtown Dubai |
| `OnDashboardLandmark_souk_al_bahar` | `souk-al-bahar` | Souk Al Bahar | Downtown Dubai |
| `OnDashboardLandmark_jbr_walk` | `jbr-walk` | JBR The Walk | Dubai Marina |
| `OnDashboardLandmark_marina_mall` | `marina-mall` | Marina Mall | Dubai Marina |
| `OnDashboardLandmark_ain_dubai` | `ain-dubai` | Ain Dubai | Dubai Marina |
| `OnDashboardLandmark_address_marina` | `address-marina` | Address Dubai Marina | Dubai Marina |
| `OnDashboardLandmark_pier_7` | `pier-7` | Pier 7 | Dubai Marina |
| `OnDashboardLandmark_media_one_hotel` | `media-one-hotel` | Media One Hotel | Dubai Marina |
| `OnDashboardLandmark_hub_zero` | `hub-zero` | Hub Zero | Dubai Marina |
| `OnDashboardLandmark_radisson_blu_media_city` | `radisson-blu-media-city` | Radisson Blu Hotel Media City | Dubai Marina |
| `OnDashboardLandmark_du_arena` | `du-arena` | du Arena | Dubai Marina |
| `OnDashboardLandmark_courtyard_tecom` | `courtyard-tecom` | Courtyard by Marriott TECOM | Dubai Marina |
| `OnDashboardLandmark_studio_city_hotel` | `studio-city-hotel` | Studio One Hotel | Dubai Marina |
| `OnDashboardLandmark_knowledge_village_cafe` | `knowledge-village-cafe` | Knowledge Village | Dubai Marina |
| `OnDashboardLandmark_bonnington_jlt` | `bonnington-jlt` | Bonnington Tower JLT | Dubai Marina |
| `OnDashboardLandmark_jlt_park` | `jlt-park` | JLT Park & Promenade | Dubai Marina |
| `OnDashboardLandmark_jw_marriott_marquis` | `jw-marriott-marquis` | JW Marriott Marquis | Downtown Dubai |
| `OnDashboardLandmark_bay_avenue_mall` | `bay-avenue-mall` | Bay Avenue Mall | Downtown Dubai |
| `OnDashboardLandmark_the_opus` | `the-opus` | The Opus by Zaha Hadid | Downtown Dubai |
| `OnDashboardLandmark_zabeel_park` | `zabeel-park` | Zabeel Park | Downtown Dubai |
| `OnDashboardLandmark_dubai_frame` | `dubai-frame` | Dubai Frame | Downtown Dubai¹ |
| `OnDashboardLandmark_karama_shopping` | `karama-shopping` | Karama Shopping Complex | Downtown Dubai |
| `OnDashboardLandmark_wafi_mall` | `wafi-mall` | Wafi Mall | Downtown Dubai |
| `OnDashboardLandmark_raffles_dubai` | `raffles-dubai` | Raffles Dubai | Downtown Dubai |
| `OnDashboardLandmark_dwtc` | `dwtc` | Dubai World Trade Centre | Downtown Dubai |
| `OnDashboardLandmark_conrad_dubai` | `conrad-dubai` | Conrad Dubai | Downtown Dubai |
| `OnDashboardLandmark_dubai_museum` | `dubai-museum` | Dubai Museum | Bur Dubai¹ |
| `OnDashboardLandmark_gold_souk` | `gold-souk` | Dubai Gold Souk | Bur Dubai¹ |
| `OnDashboardLandmark_burjuman_mall` | `burjuman-mall` | BurJuman Mall | Bur Dubai¹ |
| `OnDashboardLandmark_creek_park` | `creek-park` | Dubai Creek Park | Bur Dubai¹ |

¹ "Bur Dubai" is not a selectable cluster (`setClusterView` only accepts `Downtown
Dubai` / `Dubai Marina`) — these landmarks still resolve via
`setLandmarkView(tag)`, they just won't fire a matching `OnDashboardCluster_*`
event. `dubai-frame` also exists as two separate entries in the landmark data
(one tagged Downtown Dubai, one Bur Dubai) that both resolve to this same id
and bind event — a data duplicate to clean up upstream, not a widget bug.

**UE command:** `setLandmarkView('conrad-dubai')` or `setLandmarkView('Conrad Dubai')`

Event names are derived from tags: non-alphanumeric characters become `_`
(e.g. `burj-khalifa` → `OnDashboardLandmark_burj_khalifa`).

### Filters

| Bind event | Fired when… | Payload |
|------------|-------------|---------|
| `OnDashboardFilterChanged` | Any filter changes | full `FilterState` |
| `OnDashboardFilter_Nationality` | Nationality selection changes | `{ nationalities }` |
| `OnDashboardFilter_Category` | Category selection changes | `{ categories }` |
| `OnDashboardFilter_Payment` | Payment scheme selection changes | `{ schemes }` |
| `OnDashboardFilter_DateRange` | Date range changes | `{ date_start, date_end }` |
| `OnDashboardFilter_HourRange` | Hour-of-day range changes | `{ hour_min, hour_max }` |
| `OnDashboardFilterCleared` | "Clear all" resets every filter to default | `{}` |

**UE commands:** `clearFilters()`, `toggleFilterPanel()`

### Layers (generic + per layer)

| Bind event | Layer | Payload |
|------------|-------|---------|
| `OnDashboardLayerToggled` | *(any)* | `{ layer, enabled }` |
| `OnDashboardLayer_heatmap` | `heatmap` | `{ layer: 'heatmap', enabled }` |
| `OnDashboardLayer_columns` | `columns` | `{ layer: 'columns', enabled }` |
| `OnDashboardLayer_flags` | `flags` | `{ layer: 'flags', enabled }` |
| `OnDashboardLayer_metro` | `metro` | `{ layer: 'metro', enabled }` |
| `OnDashboardLayer_bars3d` | `bars3d` | `{ layer: 'bars3d', enabled }` |
| `OnDashboardLayersPanelToggled` | Layers panel opened/closed | `{ open }` |

**UE command:** `setLayerEnabled('heatmap', true)` — since there's no in-widget
scene, each layer toggle exists purely to tell UE5 which layer to show/hide in
its own render.

### UI chrome

| Bind event | Fired when… | Payload |
|------------|-------------|---------|
| `OnDashboardLayoutChanged` | Panel layout preset changes | `{ layout: 'default'\|'mirror'\|'focus' }` |
| `OnDashboardGlassOpacityChanged` | Glass-panel opacity slider changes | `{ glassOpacity }` |

**UE command:** `setLayout('mirror')`

### Scenario ("what-if") planner

| Bind event | Fired when… | Payload |
|------------|-------------|---------|
| `OnDashboardScenarioOpened` | Planner opened for the active cluster | `{ cluster, sector }` |
| `OnDashboardScenarioClosed` | Planner closed | `{}` |
| `OnDashboardScenarioSectorChanged` | New-venue sector changes | `{ sector }` |
| `OnDashboardScenarioCountChanged` | Hypothetical venue count changes | `{ count }` |
| `OnDashboardScenarioMonthChanged` | Projection month scrubbed | `{ months }` |
| `OnDashboardScenarioPlaybackChanged` | Play/pause toggled | `{ playing }` |

**UE commands:** `setScenarioOpen(true)`, `setScenarioSector('Restaurants')`,
`setScenarioCount(5)`, `setScenarioMonths(6)`, `setScenarioPlaying(true)`

### Blueprint example

When the player enters Downtown Dubai in UE:

```
Execute Javascript:
  window.DigitalDubaiDashboard.setClusterView('Downtown Dubai');
```

Listen for `OnDashboardCluster_Downtown_Dubai` in your UE bridge to confirm the widget
updated (or use `OnDashboardViewChanged` and parse `view` / `tag` from the JSON payload).

---

## Project layout

```
client/src/
  ue5/
    ue5Bridge.ts           window.DigitalDubaiDashboard API + UE inbound setters
    actionBridge.ts         broadcasts filter/layer/UI/scenario actions to UE
    emit.ts                 shared "broadcast to Unreal" transport
    dashboardNavigation.ts  aerial / cluster / landmark state transitions
    tagRegistry.ts          resolve cluster & landmark tags
    eventNames.ts           bind event name catalog
  components/layout/        TopBar, Breadcrumb, BottomPanels, panels
  components/charts/        Recharts donuts / area charts
  store/                    venueStore, filterStore, uiStore, scenarioStore
  data/                     landmarks, reviews, mock data, predict model
```
