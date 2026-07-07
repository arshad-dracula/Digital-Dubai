import { useEffect, useRef } from "react";
import { useLightingStore } from "../../store/lightingStore";
import { useDebugMode } from "../../hooks/useDebugMode";

const btnStyle: React.CSSProperties = {
  position: "fixed",
  left: 16,
  zIndex: 1001,
  background: "#0d1117e8",
  border: "1px solid #1e293b",
  borderRadius: 8,
  color: "#60a5fa",
  fontSize: 16,
  width: 40,
  height: 40,
  cursor: "pointer",
  backdropFilter: "blur(8px)",
};

/**
 * ?debug-only camera helpers. Scene lighting lives in ⚙ Debug → Scene Lighting
 * (Globe / Aerial / Cluster tabs).
 */
export function LightingDebugPanel({ viewer }: { viewer: any }) {
  const debug = useDebugMode();
  const cameraInfoOpen = useLightingStore((s) => s.cameraInfoOpen);
  const copyInfo = useLightingStore((s) => s.copyInfo);
  const cameraInfoRef = useRef<HTMLDivElement>(null);
  const tickRef = useRef<ReturnType<typeof setInterval>>();

  useEffect(() => {
    if (!viewer || !cameraInfoOpen) {
      if (tickRef.current) clearInterval(tickRef.current);
      return;
    }
    const C = window.Cesium;
    const tick = () => {
      const cart = viewer.camera.positionCartographic;
      if (!cart || !cameraInfoRef.current) return;
      const info = {
        lng: +C.Math.toDegrees(cart.longitude).toFixed(6),
        lat: +C.Math.toDegrees(cart.latitude).toFixed(6),
        alt: Math.round(cart.height),
        heading: +C.Math.toDegrees(viewer.camera.heading).toFixed(1),
        pitch: +C.Math.toDegrees(viewer.camera.pitch).toFixed(1),
        roll: +C.Math.toDegrees(viewer.camera.roll).toFixed(1),
      };
      cameraInfoRef.current.textContent = JSON.stringify(info, null, 2);
    };
    tick();
    tickRef.current = setInterval(tick, 200);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [viewer, cameraInfoOpen]);

  if (!debug) return null;

  const copyCamera = () => {
    if (!viewer) return;
    const C = window.Cesium;
    const cart = viewer.camera.positionCartographic;
    if (!cart) return;
    const s = `{ lng: ${C.Math.toDegrees(cart.longitude).toFixed(6)}, lat: ${C.Math.toDegrees(cart.latitude).toFixed(6)}, altitude: ${Math.round(cart.height)}, heading: ${C.Math.toDegrees(viewer.camera.heading).toFixed(1)}, pitch: ${C.Math.toDegrees(viewer.camera.pitch).toFixed(1)} }`;
    navigator.clipboard.writeText(s).catch(() => {});
    useLightingStore.setState({ cameraInfoOpen: true, copyInfo: s });
  };

  return (
    <>
      <button
        type="button"
        className="map-ctrl-btn debug-hidden"
        id="copyCameraBtn"
        onClick={copyCamera}
        style={{ ...btnStyle, bottom: 16 }}
        title="Copy camera (lighting: ⚙ Debug panel)"
      >
        📷
      </button>

      <div
        id="cameraInfo"
        ref={cameraInfoRef}
        className={`glass-panel debug-hidden${cameraInfoOpen ? " camera-info-visible" : ""}`}
        style={{
          position: "fixed",
          bottom: 80,
          left: 60,
          padding: "12px 16px",
          fontSize: 12,
          zIndex: 9999,
          maxWidth: 420,
          whiteSpace: "pre-wrap",
          color: "#fff",
        }}
      />

      {copyInfo && cameraInfoOpen && (
        <div
          id="lightingCopyInfo"
          className="glass-panel debug-hidden camera-info-visible"
          style={{
            position: "fixed",
            bottom: 80,
            left: 60,
            padding: "12px 16px",
            fontSize: 11,
            zIndex: 9999,
            maxWidth: 420,
            whiteSpace: "pre-wrap",
            color: "#94a3b8",
          }}
        >
          {copyInfo}
        </div>
      )}
    </>
  );
}
