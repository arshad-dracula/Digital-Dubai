import { useEffect, useRef, useState } from "react";
import { useDebugStore, type ClusterCam } from "../../store/debugStore";
import { useUIStore, LAYOUTS } from "../../store/uiStore";
import { captureClusterCam, flyToClusterCam, formatClusterCam } from "../../cesium/cameraControl";
import { useLightingStore } from "../../store/lightingStore";
import { applyWorldTerrainWithWaterMask } from "../../cesium/terrain";
import { CLUSTER_AREAS } from "../../types";
import { LightingControls } from "./LightingControls";

interface Telemetry {
  lat: number; lng: number; alt: number; heading: number; pitch: number;
}

type ImageryMode = "default" | "bing-roads" | "osm" | "esri" | "dark" | "light";

const mono: React.CSSProperties = { fontFamily: "ui-monospace, monospace" };
const sectionStyle: React.CSSProperties = { marginBottom: 18 };
const sectionTitleStyle: React.CSSProperties = {
  fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase",
  color: "#475569", marginBottom: 8,
};
const rowStyle: React.CSSProperties = { display: "flex", alignItems: "center", gap: 8, marginBottom: 6 };
const labelStyle: React.CSSProperties = { fontSize: 12, color: "#64748b", width: 70, flexShrink: 0 };
const numInputStyle: React.CSSProperties = {
  background: "#0f172a", border: "1px solid #334155", borderRadius: 4,
  color: "#e2e8f0", fontSize: 12, padding: "3px 7px", width: 96, outline: "none",
  ...mono,
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={sectionStyle}>
      <div style={sectionTitleStyle}>{title}</div>
      {children}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div style={rowStyle}><span style={labelStyle}>{label}</span>{children}</div>;
}

function NumInput({ value, onChange, step = 1, min, max }: {
  value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number;
}) {
  return (
    <input type="number" value={value} step={step} min={min} max={max}
      onChange={(e) => onChange(Number(e.target.value))}
      style={numInputStyle} />
  );
}

function CamEditor({
  cluster,
  cam,
  viewer,
}: {
  cluster: string;
  cam: ClusterCam;
  viewer: any;
}) {
  const setClusterCamera = useDebugStore((s) => s.setClusterCamera);
  const [localCam, setLocalCam] = useState<ClusterCam>(cam);
  const [setFeedback, setSetFeedback] = useState(false);

  useEffect(() => {
    setLocalCam(cam);
  }, [cam]);

  const applyCam = (next: ClusterCam) => {
    setLocalCam(next);
    setClusterCamera(cluster, next);
  };

  const set = (k: keyof ClusterCam, v: number) => {
    applyCam({ ...localCam, [k]: v });
  };

  const setFromCurrent = () => {
    const captured = captureClusterCam(viewer);
    if (!captured) return;
    applyCam(captured);
    setSetFeedback(true);
    setTimeout(() => setSetFeedback(false), 1800);
  };

  return (
    <div style={{ background: "#0f172a", borderRadius: 6, padding: "8px 10px", marginBottom: 8 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: "#cbd5e1", marginBottom: 6 }}>{cluster}</div>
      {(["lng", "lat", "altitude", "heading", "pitch"] as const).map((k) => (
        <Row key={k} label={k}>
          <NumInput value={localCam[k]}
            step={k === "altitude" ? 100 : k === "lng" || k === "lat" ? 0.0001 : 1}
            onChange={(v) => set(k, v)} />
        </Row>
      ))}
      <button
        type="button"
        onClick={setFromCurrent}
        disabled={!viewer}
        style={{
          marginTop: 6,
          width: "100%",
          padding: "5px 0",
          borderRadius: 5,
          fontSize: 11,
          border: `1px solid ${setFeedback ? "#16a34a" : "#334155"}`,
          background: setFeedback ? "#14532d" : "#1e293b",
          color: setFeedback ? "#4ade80" : "#94a3b8",
          cursor: viewer ? "pointer" : "not-allowed",
        }}
      >
        {setFeedback ? "✓ Set from current camera" : "Set from current camera"}
      </button>
    </div>
  );
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} style={{
      padding: "5px 0", borderRadius: 5, fontSize: 11,
      border: `1px solid ${active ? "#3b82f6" : "#1e293b"}`,
      background: active ? "#1d4ed8" : "#0f172a",
      color: active ? "white" : "#64748b",
      cursor: "pointer",
    }}>{children}</button>
  );
}

const IMAGERY_OPTIONS: { key: ImageryMode; label: string }[] = [
  { key: "default", label: "Bing Aerial" },
  { key: "bing-roads", label: "Bing Roads" },
  { key: "esri", label: "Esri Sat" },
  { key: "osm", label: "OSM" },
  { key: "dark", label: "Dark" },
  { key: "light", label: "Light" },
];

export function DebugPanel({ viewer }: { viewer: any }) {
  const [open, setOpen] = useState(false);
  const glassOpacity = useUIStore((s) => s.glassOpacity);
  const setGlassOpacity = useUIStore((s) => s.setGlassOpacity);
  const layout = useUIStore((s) => s.layout);
  const setLayout = useUIStore((s) => s.setLayout);
  const [telemetry, setTelemetry] = useState<Telemetry | null>(null);
  const [cursor, setCursor] = useState<{ lat: number; lng: number; terrainH: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const [cursorCopied, setCursorCopied] = useState(false);
  const [overviewSetFeedback, setOverviewSetFeedback] = useState(false);
  const [selectedZone, setSelectedZone] = useState(CLUSTER_AREAS[0].displayName);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const terrainInitRef = useRef(false);
  const imageryInitRef = useRef(false);
  const telRef = useRef<Telemetry | null>(null);
  const cursorRef = useRef<typeof cursor>(null);
  const cursorHandlerRef = useRef<any>(null);

  const fillAlpha = useDebugStore((s) => s.fillAlpha);
  const clusterZoneColors = useDebugStore((s) => s.clusterZoneColors);
  const overlayHeight = useDebugStore((s) => s.overlayHeight);
  const clusterCameras = useDebugStore((s) => s.clusterCameras);
  const overviewCam = useDebugStore((s) => s.overviewCam);
  const landmarkPitchDeg = useDebugStore((s) => s.landmarkPitchDeg);
  const landmarkHeadingDeg = useDebugStore((s) => s.landmarkHeadingDeg);
  const landmarkDistFactor = useDebugStore((s) => s.landmarkDistFactor);
  const terrainMode = useDebugStore((s) => s.terrainMode);
  const imageryMode = useDebugStore((s) => s.imageryMode);
  const drawnPolygons = useDebugStore((s) => s.drawnPolygons);
  const drawingZone = useDebugStore((s) => s.drawingZone);
  const drawingPoints = useDebugStore((s) => s.drawingPoints);

  const setFillAlpha = useDebugStore((s) => s.setFillAlpha);
  const setClusterZoneColor = useDebugStore((s) => s.setClusterZoneColor);
  const setOverlayHeight = useDebugStore((s) => s.setOverlayHeight);
  const setOverviewCam = useDebugStore((s) => s.setOverviewCam);
  const setLandmarkCamOffset = useDebugStore((s) => s.setLandmarkCamOffset);
  const setTerrainMode = useDebugStore((s) => s.setTerrainMode);
  const setImageryMode = useDebugStore((s) => s.setImageryMode);
  const startDrawing = useDebugStore((s) => s.startDrawing);
  const finishDrawing = useDebugStore((s) => s.finishDrawing);
  const cancelDrawing = useDebugStore((s) => s.cancelDrawing);
  const clearDrawnPolygon = useDebugStore((s) => s.clearDrawnPolygon);

  useEffect(() => {
    if (!viewer || !open) {
      if (tickRef.current) clearInterval(tickRef.current);
      return;
    }
    const C = window.Cesium;
    const tick = () => {
      const cart = viewer.camera.positionCartographic;
      if (!cart) return;
      const t = {
        lat: +C.Math.toDegrees(cart.latitude).toFixed(6),
        lng: +C.Math.toDegrees(cart.longitude).toFixed(6),
        alt: Math.round(cart.height),
        heading: +C.Math.toDegrees(viewer.camera.heading).toFixed(1),
        pitch: +C.Math.toDegrees(viewer.camera.pitch).toFixed(1),
      };
      setTelemetry(t);
      telRef.current = t;
    };
    tick();
    tickRef.current = setInterval(tick, 100);
    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  }, [viewer, open]);

  // Cursor globe-pick tracking
  useEffect(() => {
    cursorHandlerRef.current?.destroy();
    cursorHandlerRef.current = null;
    if (!viewer || !open) return;
    const C = window.Cesium;
    const handler = new C.ScreenSpaceEventHandler(viewer.scene.canvas);
    handler.setInputAction((e: any) => {
      const ray = viewer.camera.getPickRay(e.endPosition);
      if (!ray) return;
      const cart3 = viewer.scene.globe.pick(ray, viewer.scene);
      if (!cart3) { setCursor(null); return; }
      const carto = C.Cartographic.fromCartesian(cart3);
      const pt = {
        lat: +C.Math.toDegrees(carto.latitude).toFixed(6),
        lng: +C.Math.toDegrees(carto.longitude).toFixed(6),
        terrainH: Math.round(carto.height),
      };
      cursorRef.current = pt;
      setCursor(pt);
    }, C.ScreenSpaceEventType.MOUSE_MOVE);
    cursorHandlerRef.current = handler;
    return () => { handler.destroy(); cursorHandlerRef.current = null; };
  }, [viewer, open]);

  useEffect(() => {
    if (!viewer) return;
    if (!terrainInitRef.current) { terrainInitRef.current = true; return; }
    const C = window.Cesium;
    if (terrainMode === "flat") {
      viewer.terrainProvider = new C.EllipsoidTerrainProvider();
    } else {
      applyWorldTerrainWithWaterMask(viewer, C).catch((err) =>
        console.warn("World terrain with water mask failed:", err),
      );
    }
  }, [viewer, terrainMode]);

  useEffect(() => {
    if (!viewer) return;
    if (!imageryInitRef.current) { imageryInitRef.current = true; return; }
    const C = window.Cesium;
    const layers = viewer.imageryLayers;
    const apply = (prov: any) => {
      if (!viewer.isDestroyed()) {
        layers.removeAll();
        layers.addImageryProvider(prov);
        useLightingStore.getState().applySceneToViewer();
      }
    };
    if (imageryMode === "osm") {
      apply(new C.UrlTemplateImageryProvider({
        url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        credit: "© OpenStreetMap contributors",
      }));
    } else if (imageryMode === "esri") {
      C.ArcGisMapServerImageryProvider.fromUrl(
        "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer"
      ).then(apply).catch(() => {});
    } else if (imageryMode === "dark") {
      apply(new C.UrlTemplateImageryProvider({
        url: "https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
        credit: "© CARTO © OpenStreetMap contributors",
        maximumLevel: 19,
      }));
    } else if (imageryMode === "light") {
      apply(new C.UrlTemplateImageryProvider({
        url: "https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
        credit: "© CARTO © OpenStreetMap contributors",
        maximumLevel: 19,
      }));
    } else if (imageryMode === "bing-roads") {
      C.IonImageryProvider.fromAssetId(3).then(apply).catch(() => {});
    } else {
      C.IonImageryProvider.fromAssetId(2).then(apply).catch(() => {});
    }
  }, [viewer, imageryMode]);

  const flyCluster = (cluster: string) => {
    if (!viewer) return;
    const cam = useDebugStore.getState().clusterCameras[cluster];
    if (cam) flyToClusterCam(cam);
  };

  const setOverviewFromCurrent = () => {
    const captured = captureClusterCam(viewer);
    if (!captured) return;
    setOverviewCam(captured);
    setOverviewSetFeedback(true);
    setTimeout(() => setOverviewSetFeedback(false), 1800);
  };

  const copyCamera = () => {
    const t = telRef.current;
    if (!t) return;
    const s = formatClusterCam({
      lng: t.lng,
      lat: t.lat,
      altitude: t.alt,
      heading: t.heading,
      pitch: t.pitch,
    });
    navigator.clipboard.writeText(s).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  const panelStyle: React.CSSProperties = {
    position: "fixed", bottom: 52, right: 16,
    width: 324,
    maxHeight: "calc(100vh - 120px)",
    overflowY: "auto",
    background: "#0d1117ee",
    backdropFilter: "blur(16px)",
    border: "1px solid #1e293b",
    borderRadius: 10,
    padding: "14px 14px",
    zIndex: 300,
    color: "#e2e8f0",
    fontSize: 13,
    ...mono,
  };

  return (
    <>
      {/* Toggle button — bottom right */}
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          position: "fixed", bottom: 16, right: 16,
          zIndex: 301,
          background: "#0d1117e8",
          border: "1px solid #1e293b",
          borderRadius: 8,
          color: open ? "#94a3b8" : "#60a5fa",
          fontSize: 12,
          padding: "6px 14px",
          cursor: "pointer",
          backdropFilter: "blur(8px)",
          letterSpacing: "0.04em",
          ...mono,
        }}
      >
        {open ? "✕ Close" : "⚙ Debug"}
      </button>

      {open && (
        <div style={panelStyle}>
          {/* UI Appearance */}
          <Section title="UI Appearance">
            <Row label="Opacity">
              <input
                type="range" min={0.1} max={1} step={0.02}
                value={glassOpacity}
                onChange={(e) => setGlassOpacity(Number(e.target.value))}
                style={{ flex: 1, accentColor: "#00d4aa" }}
              />
              <span style={{ width: 36, textAlign: "right", color: "#38bdf8", ...mono }}>
                {Math.round(glassOpacity * 100)}%
              </span>
            </Row>
            <div style={{ marginTop: 6 }}>
              <span style={labelStyle}>Layout</span>
              <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                {LAYOUTS.map((l) => (
                  <button
                    key={l.id}
                    onClick={() => setLayout(l.id)}
                    title={l.hint}
                    style={{
                      flex: 1, padding: "6px 0", borderRadius: 6, fontSize: 11, cursor: "pointer",
                      border: `1px solid ${layout === l.id ? "#00d4aa" : "#334155"}`,
                      background: layout === l.id ? "rgba(0,212,170,0.15)" : "#1e293b",
                      color: layout === l.id ? "#00d4aa" : "#94a3b8",
                      ...mono,
                    }}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
          </Section>

          {/* Camera Position */}
          <Section title="Camera Position">
            <div style={{ background: "#0f172a", borderRadius: 6, padding: "8px 10px" }}>
              {telemetry ? (
                <>
                  {(["lat", "lng", "alt", "heading", "pitch"] as const).map((k) => (
                    <div key={k} style={{ display: "flex", justifyContent: "space-between", lineHeight: 1.9 }}>
                      <span style={{ color: "#475569" }}>{k}</span>
                      <span style={{ color: "#38bdf8" }}>{telemetry[k]}</span>
                    </div>
                  ))}
                  <button onClick={copyCamera} style={{
                    marginTop: 8, width: "100%", padding: "5px 0",
                    borderRadius: 5, fontSize: 11,
                    border: `1px solid ${copied ? "#16a34a" : "#334155"}`,
                    background: copied ? "#14532d" : "#1e293b",
                    color: copied ? "#4ade80" : "#94a3b8",
                    cursor: "pointer",
                  }}>
                    {copied ? "✓ Copied!" : "Copy { lng, lat, altitude, heading, pitch }"}
                  </button>
                </>
              ) : (
                <span style={{ color: "#334155", fontSize: 12 }}>Loading…</span>
              )}
            </div>
          </Section>

          {/* Cursor / Globe Pick */}
          <Section title="Cursor Position">
            <div style={{ background: "#0f172a", borderRadius: 6, padding: "8px 10px" }}>
              {cursor ? (
                <>
                  {(["lat", "lng", "terrainH"] as const).map((k) => (
                    <div key={k} style={{ display: "flex", justifyContent: "space-between", lineHeight: 1.9 }}>
                      <span style={{ color: "#475569" }}>{k === "terrainH" ? "height" : k}</span>
                      <span style={{ color: "#a78bfa" }}>{k === "terrainH" ? `${cursor[k]} m` : cursor[k]}</span>
                    </div>
                  ))}
                  <button onClick={() => {
                    const c = cursorRef.current;
                    if (!c) return;
                    const s = `{ lng: ${c.lng}, lat: ${c.lat}, altitude: ${c.terrainH} }`;
                    navigator.clipboard.writeText(s).then(() => {
                      setCursorCopied(true);
                      setTimeout(() => setCursorCopied(false), 1800);
                    });
                  }} style={{
                    marginTop: 8, width: "100%", padding: "5px 0",
                    borderRadius: 5, fontSize: 11,
                    border: `1px solid ${cursorCopied ? "#16a34a" : "#334155"}`,
                    background: cursorCopied ? "#14532d" : "#1e293b",
                    color: cursorCopied ? "#4ade80" : "#94a3b8",
                    cursor: "pointer",
                  }}>
                    {cursorCopied ? "✓ Copied!" : "Copy { lng, lat, altitude }"}
                  </button>
                </>
              ) : (
                <span style={{ color: "#334155", fontSize: 12 }}>Move cursor over globe…</span>
              )}
            </div>
          </Section>

          {/* Aerial View Camera */}
          <Section title="Aerial View Camera">
            <div style={{ background: "#0f172a", borderRadius: 6, padding: "8px 10px", marginBottom: 8 }}>
              {(["lng", "lat", "altitude", "heading", "pitch"] as const).map((k) => (
                <Row key={k} label={k}>
                  <NumInput value={overviewCam[k]}
                    step={k === "altitude" ? 500 : k === "lng" || k === "lat" ? 0.001 : 1}
                    onChange={(v) => setOverviewCam({ [k]: v })} />
                </Row>
              ))}
              <button
                type="button"
                onClick={setOverviewFromCurrent}
                disabled={!viewer}
                style={{
                  marginTop: 6,
                  width: "100%",
                  padding: "5px 0",
                  borderRadius: 5,
                  fontSize: 11,
                  border: `1px solid ${overviewSetFeedback ? "#16a34a" : "#334155"}`,
                  background: overviewSetFeedback ? "#14532d" : "#1e293b",
                  color: overviewSetFeedback ? "#4ade80" : "#94a3b8",
                  cursor: viewer ? "pointer" : "not-allowed",
                }}
              >
                {overviewSetFeedback ? "✓ Set from current camera" : "Set from current camera"}
              </button>
            </div>
            <button onClick={() => {
              if (!viewer) return;
              flyToClusterCam(overviewCam, 2);
            }} style={{
              width: "100%", marginBottom: 10,
              padding: "5px 0", borderRadius: 5, fontSize: 11,
              border: "1px solid #1e3a5f", background: "#0f2845",
              color: "#60a5fa", cursor: "pointer",
            }}>Fly → Aerial View</button>
          </Section>

          {/* Cluster Cameras */}
          <Section title="Cluster Cameras">
            {Object.entries(clusterCameras).map(([cluster, cam]) => (
              <div key={cluster}>
                <CamEditor cluster={cluster} cam={cam} viewer={viewer} />
                <button onClick={() => flyCluster(cluster)} style={{
                  width: "100%", marginTop: -4, marginBottom: 10,
                  padding: "5px 0", borderRadius: 5, fontSize: 11,
                  border: "1px solid #1e3a5f", background: "#0f2845",
                  color: "#60a5fa", cursor: "pointer",
                }}>Fly → {cluster}</button>
              </div>
            ))}
          </Section>

          {/* Landmark Camera Offset */}
          <Section title="Landmark Camera Offset">
            <Row label="Pitch°">
              <NumInput value={landmarkPitchDeg} min={-90} max={0}
                onChange={(v) => setLandmarkCamOffset({ landmarkPitchDeg: v })} />
            </Row>
            <Row label="Heading°">
              <NumInput value={landmarkHeadingDeg} min={-180} max={180}
                onChange={(v) => setLandmarkCamOffset({ landmarkHeadingDeg: v })} />
            </Row>
            {/* Zoom on landmark click — higher = farther out (less zoom) */}
            <Row label="Zoom dist">
              <input type="range" min={1} max={12} step={0.5} value={landmarkDistFactor}
                onChange={(e) => setLandmarkCamOffset({ landmarkDistFactor: Number(e.target.value) })}
                style={{ flex: 1, accentColor: "#00D4AA" }} />
              <span style={{ fontSize: 11, color: "#94a3b8", width: 34, textAlign: "right" }}>
                {landmarkDistFactor.toFixed(1)}×
              </span>
            </Row>
          </Section>

          {/* Area Appearance */}
          <Section title="Area Appearance">
            {CLUSTER_AREAS.map((area) => (
              <Row key={area.displayName} label={area.displayName.split(" ")[0]}>
                <input
                  type="color"
                  value={clusterZoneColors[area.displayName] ?? area.color}
                  onChange={(e) => setClusterZoneColor(area.displayName, e.target.value)}
                  style={{ width: 36, height: 24, padding: 0, border: "1px solid #334155", borderRadius: 4, cursor: "pointer", background: "transparent" }}
                  title={`${area.displayName} zone colour`}
                />
                <span style={{ fontSize: 11, color: "#94a3b8", flex: 1 }}>
                  {clusterZoneColors[area.displayName] ?? area.color}
                </span>
              </Row>
            ))}
            <Row label="Fill α">
              <input type="range" min={0} max={0.6} step={0.01} value={fillAlpha}
                onChange={(e) => setFillAlpha(Number(e.target.value))}
                style={{ flex: 1, accentColor: "#3b82f6" }} />
              <span style={{ fontSize: 11, color: "#94a3b8", width: 32, textAlign: "right" }}>
                {fillAlpha.toFixed(2)}
              </span>
            </Row>
            <Row label="Height m">
              <input type="range" min={0} max={500} step={10} value={overlayHeight}
                onChange={(e) => setOverlayHeight(Number(e.target.value))}
                style={{ flex: 1, accentColor: "#3b82f6" }} />
              <span style={{ fontSize: 11, color: "#94a3b8", width: 36, textAlign: "right" }}>
                {overlayHeight}m
              </span>
            </Row>
          </Section>

          {/* Draw Zones */}
          <Section title="Draw Zones">
            <div style={{ marginBottom: 8 }}>
              <select
                value={selectedZone}
                onChange={(e) => setSelectedZone(e.target.value)}
                disabled={!!drawingZone}
                style={{
                  width: "100%", background: "#0f172a", border: "1px solid #334155",
                  borderRadius: 4, color: "#e2e8f0", fontSize: 12, padding: "4px 8px",
                  outline: "none", marginBottom: 8,
                }}
              >
                {CLUSTER_AREAS.map((a) => (
                  <option key={a.displayName} value={a.displayName}
                    style={{ background: "#0f172a" }}>
                    {a.displayName}{drawnPolygons[a.displayName] ? " ✓" : ""}
                  </option>
                ))}
              </select>

              {!drawingZone ? (
                <button
                  onClick={() => startDrawing(selectedZone)}
                  style={{
                    width: "100%", padding: "6px 0", borderRadius: 5, fontSize: 11,
                    border: "1px solid #3b82f6", background: "#1d4ed8",
                    color: "white", cursor: "pointer",
                  }}
                >
                  Start Drawing "{selectedZone}"
                </button>
              ) : (
                <div>
                  <div style={{ fontSize: 11, color: "#fbbf24", marginBottom: 6 }}>
                    Drawing "{drawingZone}" — {drawingPoints.length} point{drawingPoints.length !== 1 ? "s" : ""}
                    {drawingPoints.length < 3 ? " (need ≥ 3)" : " — ready to finish"}
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      onClick={finishDrawing}
                      disabled={drawingPoints.length < 3}
                      style={{
                        flex: 1, padding: "5px 0", borderRadius: 5, fontSize: 11,
                        border: `1px solid ${drawingPoints.length >= 3 ? "#16a34a" : "#334155"}`,
                        background: drawingPoints.length >= 3 ? "#14532d" : "#1e293b",
                        color: drawingPoints.length >= 3 ? "#4ade80" : "#64748b",
                        cursor: drawingPoints.length >= 3 ? "pointer" : "not-allowed",
                      }}
                    >Finish</button>
                    <button
                      onClick={cancelDrawing}
                      style={{
                        flex: 1, padding: "5px 0", borderRadius: 5, fontSize: 11,
                        border: "1px solid #7f1d1d", background: "#450a0a",
                        color: "#f87171", cursor: "pointer",
                      }}
                    >Cancel</button>
                  </div>
                </div>
              )}
            </div>

            {CLUSTER_AREAS.filter((a) => drawnPolygons[a.displayName]).length > 0 && (
              <div style={{ marginTop: 6 }}>
                <div style={{ fontSize: 10, color: "#475569", marginBottom: 4 }}>Custom polygons:</div>
                {CLUSTER_AREAS.filter((a) => drawnPolygons[a.displayName]).map((a) => (
                  <div key={a.displayName} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                    <span style={{ fontSize: 11, color: "#94a3b8" }}>
                      {a.displayName} ({drawnPolygons[a.displayName].length} pts)
                    </span>
                    <button
                      onClick={() => clearDrawnPolygon(a.displayName)}
                      style={{
                        padding: "2px 8px", borderRadius: 4, fontSize: 10,
                        border: "1px solid #7f1d1d", background: "transparent",
                        color: "#f87171", cursor: "pointer",
                      }}
                    >Clear</button>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* Terrain */}
          <Section title="Terrain">
            <div style={{ display: "flex", gap: 8 }}>
              {(["world", "flat"] as const).map((m) => (
                <TabBtn key={m} active={terrainMode === m} onClick={() => setTerrainMode(m)}>
                  {m === "world" ? "World Terrain" : "Flat"}
                </TabBtn>
              ))}
            </div>
          </Section>

          {/* Scene Lighting — globe / aerial / cluster presets */}
          <Section title="Scene Lighting">
            <LightingControls compact />
          </Section>

          {/* Imagery */}
          <Section title="Imagery Layer">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
              {IMAGERY_OPTIONS.map(({ key, label }) => (
                <TabBtn key={key} active={imageryMode === key} onClick={() => setImageryMode(key as ImageryMode)}>
                  {label}
                </TabBtn>
              ))}
            </div>
          </Section>
        </div>
      )}
    </>
  );
}
