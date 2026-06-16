import { useCallback, useEffect, useRef, useState } from "react";
import { useVenueStore } from "../../store/venueStore";

type LngLat = [number, number];
const CLUSTERS = ["Downtown Dubai", "Dubai Marina", "Bur Dubai"] as const;
type ClusterName = (typeof CLUSTERS)[number];

function pickGlobe(viewer: any, windowPos: any): LngLat | null {
  try {
    const C = window.Cesium;
    const ray = viewer.camera.getPickRay(windowPos);
    const pos = viewer.scene.globe.pick(ray, viewer.scene);
    if (!pos) return null;
    const c = C.Cartographic.fromCartesian(pos);
    return [
      parseFloat(C.Math.toDegrees(c.longitude).toFixed(6)),
      parseFloat(C.Math.toDegrees(c.latitude).toFixed(6)),
    ];
  } catch {
    return null;
  }
}

/**
 * Dev-only polygon drawing tool. Draw outlines for each cluster, copy the
 * formatted coordinates, paste them into CLUSTER_OUTLINES in types/index.ts,
 * then delete this component.
 */
export function DrawTool({ viewer, topOffset = 170 }: { viewer: any; topOffset?: number }) {
  const [open, setOpen] = useState(false);
  const [cluster, setCluster] = useState<ClusterName>("Downtown Dubai");
  const [drawing, setDrawing] = useState(false);
  const [vertsState, setVertsState] = useState<LngLat[]>([]);
  const [saved, setSaved] = useState<Partial<Record<ClusterName, LngLat[]>>>({});
  const [copied, setCopied] = useState(false);

  const setAreaDrawing = useVenueStore((s) => s.setAreaDrawing);

  // mutable refs so Cesium callbacks always read latest values
  const vertsRef = useRef<LngLat[]>([]);
  const clusterRef = useRef<ClusterName>(cluster);
  const mouseCartRef = useRef<any>(null);

  useEffect(() => { vertsRef.current = vertsState; }, [vertsState]);
  useEffect(() => { clusterRef.current = cluster; }, [cluster]);

  // saved outline entities keyed by cluster
  const savedEntities = useRef<Partial<Record<ClusterName, { poly: any; line: any }>>>({});
  // dynamic preview entities (exist only while drawing)
  const previewEntities = useRef<{ line: any; fill: any } | null>(null);

  // ── finish: close polygon, persist entity, record coords ──────────────────
  const finishPolygon = useCallback(() => {
    const verts = vertsRef.current;
    const c = clusterRef.current;
    setDrawing(false);
    setAreaDrawing(false);
    setVertsState([]);
    vertsRef.current = [];

    if (verts.length < 3 || !viewer || viewer.isDestroyed()) return;

    const C = window.Cesium;
    const positions = verts.map(([lng, lat]) => C.Cartesian3.fromDegrees(lng, lat, 2));

    // remove previous saved outline for this cluster
    const prev = savedEntities.current[c];
    if (prev) {
      viewer.entities.remove(prev.poly);
      viewer.entities.remove(prev.line);
    }

    const poly = viewer.entities.add({
      polygon: {
        hierarchy: positions,
        material: C.Color.fromCssColorString("#42A5F5").withAlpha(0.18),
        height: 0,
        heightReference: C.HeightReference.CLAMP_TO_GROUND,
      },
    });
    const line = viewer.entities.add({
      polyline: {
        positions: [...positions, positions[0]],
        width: 3,
        material: C.Color.fromCssColorString("#42A5F5"),
        clampToGround: true,
      },
    });
    savedEntities.current[c] = { poly, line };
    setSaved((prev) => ({ ...prev, [c]: verts }));
  }, [viewer, setAreaDrawing]);

  // ── drawing mode: setup Cesium handler + preview entities ─────────────────
  useEffect(() => {
    if (!drawing || !viewer) return;
    const C = window.Cesium;

    // CallbackProperty-based preview reads from refs every frame
    const previewLine = viewer.entities.add({
      polyline: {
        positions: new C.CallbackProperty(() => {
          const pts = vertsRef.current.map(([lng, lat]) =>
            C.Cartesian3.fromDegrees(lng, lat, 5)
          );
          if (mouseCartRef.current) pts.push(mouseCartRef.current);
          if (pts.length > 1) pts.push(pts[0]); // close preview ring
          return pts;
        }, false),
        width: 2,
        material: new C.PolylineDashMaterialProperty({
          color: C.Color.YELLOW.withAlpha(0.9),
          dashLength: 14,
        }),
        clampToGround: true,
      },
    });

    const previewFill = viewer.entities.add({
      polygon: {
        hierarchy: new C.CallbackProperty(() => {
          if (vertsRef.current.length < 3) return null;
          return new C.PolygonHierarchy(
            vertsRef.current.map(([lng, lat]) => C.Cartesian3.fromDegrees(lng, lat, 5))
          );
        }, false),
        material: C.Color.YELLOW.withAlpha(0.08),
        height: 0,
        heightReference: C.HeightReference.CLAMP_TO_GROUND,
      },
    });

    previewEntities.current = { line: previewLine, fill: previewFill };

    // continuous render needed while drawing
    viewer.scene.requestRenderMode = false;

    const handler = new C.ScreenSpaceEventHandler(viewer.scene.canvas);

    handler.setInputAction((e: any) => {
      const ray = viewer.camera.getPickRay(e.endPosition);
      mouseCartRef.current = viewer.scene.globe.pick(ray, viewer.scene) ?? null;
    }, C.ScreenSpaceEventType.MOUSE_MOVE);

    handler.setInputAction((e: any) => {
      const pt = pickGlobe(viewer, e.position);
      if (!pt) return;
      vertsRef.current = [...vertsRef.current, pt];
      setVertsState([...vertsRef.current]);
    }, C.ScreenSpaceEventType.LEFT_CLICK);

    // double-click ends drawing; LEFT_CLICK fires once before this, so remove that extra vertex
    handler.setInputAction(() => {
      vertsRef.current = vertsRef.current.slice(0, -1);
      setVertsState([...vertsRef.current]);
      finishPolygon();
    }, C.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);

    return () => {
      handler.destroy();
      mouseCartRef.current = null;
      if (!viewer.isDestroyed()) {
        viewer.entities.remove(previewLine);
        viewer.entities.remove(previewFill);
      }
      previewEntities.current = null;
      viewer.scene.requestRenderMode = true;
    };
  }, [drawing, viewer, finishPolygon]);

  // ── format output ──────────────────────────────────────────────────────────
  const formatted = Object.entries(saved)
    .map(([c, verts]) => {
      const rows = verts!.map(([lng, lat]) => `    [${lng}, ${lat}]`).join(",\n");
      return `  "${c}": [\n${rows},\n  ]`;
    })
    .join(",\n");

  const copyToClipboard = () => {
    navigator.clipboard?.writeText(
      `export const CLUSTER_OUTLINES: Record<string, [number, number][]> = {\n${formatted}\n};`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // ── UI ─────────────────────────────────────────────────────────────────────
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="glass-panel pointer-events-auto rounded-full px-3 py-1.5 text-[11px] font-semibold text-gray-400 hover:text-white"
        style={{ position: "absolute", top: topOffset, right: 20, zIndex: 15, transition: "top 0.3s ease" }}
      >
        ✏ Draw Areas
      </button>
    );
  }

  return (
    <div
      className="glass-panel pointer-events-auto flex flex-col"
      style={{ position: "absolute", top: 170, right: 20, width: 272, zIndex: 15 }}
    >
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-white">
          ✏ Polygon Draw Tool
        </span>
        <button
          onClick={() => {
            if (drawing) {
              setDrawing(false);
              setAreaDrawing(false);
              setVertsState([]);
              vertsRef.current = [];
            }
            setOpen(false);
          }}
          className="text-[11px] text-gray-500 hover:text-white"
        >
          ✕
        </button>
      </div>

      <div className="p-3 space-y-3">
        {/* cluster selector */}
        <div>
          <div className="mb-1 text-[10px] font-medium text-gray-400">Target cluster</div>
          <select
            value={cluster}
            onChange={(e) => setCluster(e.target.value as ClusterName)}
            disabled={drawing}
            className="w-full rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-[11px] text-gray-200 disabled:opacity-40 [&>option]:bg-gray-900"
          >
            {CLUSTERS.map((c) => (
              <option key={c} value={c}>
                {c} {saved[c] ? `(${saved[c]!.length} pts ✓)` : ""}
              </option>
            ))}
          </select>
        </div>

        {drawing ? (
          /* ── active drawing ── */
          <div className="space-y-2">
            <p className="text-[11px] text-yellow-400">
              Click to place vertices · Double-click to close
            </p>
            <p className="text-[10px] text-gray-500">{vertsState.length} vertices</p>
            <div className="flex gap-2">
              <button
                onClick={finishPolygon}
                disabled={vertsState.length < 3}
                className="flex-1 rounded-lg bg-emerald-600 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-30"
              >
                Close polygon
              </button>
              <button
                onClick={() => {
                  setDrawing(false);
                  setAreaDrawing(false);
                  setVertsState([]);
                  vertsRef.current = [];
                }}
                className="rounded-lg border border-white/10 px-2 py-1.5 text-[11px] text-gray-400 hover:text-white"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          /* ── idle ── */
          <button
            onClick={() => {
              setVertsState([]);
              vertsRef.current = [];
              setDrawing(true);
              setAreaDrawing(true);
            }}
            className="w-full rounded-lg bg-blue-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-500"
          >
            {saved[cluster] ? "Redraw" : "Start drawing"}
          </button>
        )}

        {/* saved cluster status pills */}
        {CLUSTERS.some((c) => saved[c]) && (
          <div className="flex flex-wrap gap-1">
            {CLUSTERS.map((c) =>
              saved[c] ? (
                <span
                  key={c}
                  className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-400"
                >
                  {c.split(" ")[0]} ✓
                </span>
              ) : (
                <span key={c} className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-gray-600">
                  {c.split(" ")[0]}
                </span>
              )
            )}
          </div>
        )}

        {/* coordinate output */}
        {Object.keys(saved).length > 0 && (
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[10px] text-gray-400">
                Paste into <code className="text-gray-300">CLUSTER_OUTLINES</code>
              </span>
              <button
                onClick={copyToClipboard}
                className={`text-[10px] font-semibold transition-colors ${copied ? "text-emerald-400" : "text-blue-400 hover:text-blue-300"}`}
              >
                {copied ? "Copied!" : "Copy all"}
              </button>
            </div>
            <pre className="max-h-44 overflow-y-auto rounded-lg bg-black/50 p-2 text-[9px] leading-relaxed text-green-400">
              {formatted}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
