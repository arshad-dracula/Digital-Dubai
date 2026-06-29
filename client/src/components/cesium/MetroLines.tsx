import { useEffect, useRef, useState } from "react";
import { useFilterStore } from "../../store/filterStore";
import { METRO_LINES, METRO_STATIONS, type MetroStation } from "../../data/metro";

const LINE_HEIGHT = 35;
const SPLINE_SEGMENTS = 14;

/** Catmull-Rom spline through station coords for smooth, map-like curves. */
function smoothLinePositions(stations: MetroStation[], C: any): any[] {
  const ctrl = stations.map((s) => C.Cartesian3.fromDegrees(s.lng, s.lat, LINE_HEIGHT));
  if (ctrl.length < 2) return ctrl;
  if (ctrl.length === 2) return ctrl;

  const times = ctrl.map((_: any, i: number) => i);
  const spline = new C.CatmullRomSpline({ times, points: ctrl });
  const positions: any[] = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    for (let s = 0; s < SPLINE_SEGMENTS; s++) {
      positions.push(spline.evaluate(i + s / SPLINE_SEGMENTS));
    }
  }
  positions.push(ctrl[ctrl.length - 1]);
  return positions;
}

/** Dubai Metro Red/Green lines + stations. Stop names show on hover only. */
export function MetroLines({ viewer }: { viewer: any }) {
  const visible = useFilterStore((s) => s.layers.metro);
  const entitiesRef = useRef<any[]>([]);
  const handlerRef = useRef<any>(null);
  const [tip, setTip] = useState<{ x: number; y: number; name: string; color: string } | null>(null);

  useEffect(() => {
    if (!viewer || viewer.isDestroyed()) return;
    const C = window.Cesium;

    for (const e of entitiesRef.current) viewer.entities.remove(e);
    entitiesRef.current = [];
    handlerRef.current?.destroy();
    handlerRef.current = null;
    setTip(null);

    if (!visible) { viewer.scene.requestRender?.(); return; }

    for (const line of METRO_LINES) {
      if (line.stations.length < 2) continue;
      const color = C.Color.fromCssColorString(line.color);
      const positions = smoothLinePositions(line.stations, C);

      entitiesRef.current.push(viewer.entities.add({
        name: line.name,
        polyline: {
          positions,
          width: 5,
          arcType: C.ArcType.NONE,
          material: new C.PolylineGlowMaterialProperty({ glowPower: 0.25, color }),
        },
      }));
    }

    for (const st of METRO_STATIONS) {
      const lineColor = METRO_LINES.find((l) => l.stations.some((s) => s.name === st.name))?.color ?? "#E53935";
      const color = C.Color.fromCssColorString(lineColor);
      entitiesRef.current.push(viewer.entities.add({
        position: C.Cartesian3.fromDegrees(st.lng, st.lat, LINE_HEIGHT),
        point: {
          pixelSize: 9,
          color: C.Color.WHITE,
          outlineColor: color,
          outlineWidth: 3,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        properties: { _metroStop: st.name, _metroColor: lineColor },
      }));
    }

    const handler = new C.ScreenSpaceEventHandler(viewer.scene.canvas);
    handler.setInputAction((e: any) => {
      const picked = viewer.scene.pick(e.endPosition);
      const name = picked?.id?.properties?._metroStop?.getValue?.();
      if (name) {
        setTip({
          x: e.endPosition.x,
          y: e.endPosition.y,
          name,
          color: picked.id.properties._metroColor.getValue(),
        });
        viewer.scene.canvas.style.cursor = "pointer";
      } else {
        setTip(null);
      }
    }, C.ScreenSpaceEventType.MOUSE_MOVE);
    handlerRef.current = handler;

    viewer.scene.requestRender?.();
    return () => {
      if (viewer.isDestroyed()) return;
      handler.destroy();
      for (const e of entitiesRef.current) viewer.entities.remove(e);
      entitiesRef.current = [];
    };
  }, [viewer, visible]);

  if (!tip) return null;
  return (
    <div
      className="glass-panel pointer-events-none"
      style={{
        position: "fixed", left: tip.x + 12, top: tip.y - 30, zIndex: 40,
        padding: "4px 9px", fontSize: 11, fontWeight: 600, color: "#fff",
        borderLeft: `3px solid ${tip.color}`, whiteSpace: "nowrap",
      }}
    >
      {tip.name}
    </div>
  );
}
