import { useEffect, useRef } from "react";
import { useVenueStore } from "../../store/venueStore";
import {
  centerGlobeOnDubai,
  flyToDubaiEntry,
  applyGlobeLighting,
  DUBAI_MARKER,
} from "../../cesium/cameraControl";

/**
 * Globe-entry scene. While `phase === 'globe'` the camera sits in space
 * with a pulsing "Dubai" marker; clicking it (or pressing Enter) flies
 * the cinematic 4s descent into the Dubai aerial view, fades the UI in,
 * and hands control to the normal cluster flow.
 */
export function GlobeEntry({ viewer }: { viewer: any }) {
  const phase = useVenueStore((s) => s.phase);
  const setPhase = useVenueStore((s) => s.setPhase);
  const setAppReady = useVenueStore((s) => s.setAppReady);

  const markerRef = useRef<any>(null);
  const pulseRef = useRef<any>(null);
  const clickHandlerRef = useRef<any>(null);
  const enteringRef = useRef(false);

  // Build the marker + center the globe when we (re)enter the globe phase.
  useEffect(() => {
    if (!viewer || phase !== "globe") return;
    const C = window.Cesium;
    let cancelled = false;
    enteringRef.current = false;

    const pos = C.Cartesian3.fromDegrees(DUBAI_MARKER.lng, DUBAI_MARKER.lat, 0);

    const addMarker = () => {
      if (cancelled || viewer.isDestroyed()) return;
      markerRef.current = viewer.entities.add({
        position: pos,
        point: {
          pixelSize: 16,
          color: C.Color.fromCssColorString("#00D4AA"),
          outlineColor: C.Color.fromCssColorString("#00D4AA").withAlpha(0.3),
          outlineWidth: 8,
          disableDepthTestDistance: Number.MAX_VALUE,
        },
        label: {
          text: "Dubai",
          font: "600 14px Poppins, system-ui, sans-serif",
          fillColor: C.Color.WHITE,
          outlineColor: C.Color.BLACK,
          outlineWidth: 4,
          style: C.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new C.Cartesian2(0, -28),
          disableDepthTestDistance: Number.MAX_VALUE,
        },
        properties: { _dubaiGlobeMarker: true },
      });

      let phase01 = 0;
      pulseRef.current = viewer.entities.add({
        position: pos,
        point: {
          pixelSize: new C.CallbackProperty(() => {
            phase01 += 0.03;
            return 10 + 14 * Math.abs(Math.sin(phase01));
          }, false),
          color: new C.CallbackProperty(() => {
            const a = 0.1 + 0.25 * Math.abs(Math.sin(phase01));
            return C.Color.fromCssColorString("#00D4AA").withAlpha(a);
          }, false),
          outlineWidth: 0,
          disableDepthTestDistance: Number.MAX_VALUE,
        },
      });
    };

    // Restore globe lighting (covers the return-from-aerial path), then fly
    // out to the centred top-down globe view and drop the marker.
    applyGlobeLighting();
    const t = setTimeout(() => {
      centerGlobeOnDubai().then(() => addMarker());
    }, 600);

    // Click the marker → enter.
    const handler = new C.ScreenSpaceEventHandler(viewer.canvas);
    handler.setInputAction((click: any) => {
      const picked = viewer.scene.pick(click.position);
      if (
        picked?.id &&
        (picked.id === markerRef.current ||
          picked.id === pulseRef.current ||
          picked.id?.properties?._dubaiGlobeMarker)
      ) {
        enter();
      }
    }, C.ScreenSpaceEventType.LEFT_CLICK);
    clickHandlerRef.current = handler;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter") enter();
    };
    window.addEventListener("keydown", onKey);

    const enter = () => {
      if (enteringRef.current) return;
      enteringRef.current = true;
      // Reveal the UI partway through the 4s descent.
      setTimeout(() => setAppReady(true), 2400);
      flyToDubaiEntry().then(() => {
        if (viewer.isDestroyed()) return;
        removeMarker();
        setPhase("aerial");
        setAppReady(true);
      });
    };

    const removeMarker = () => {
      if (markerRef.current) { viewer.entities.remove(markerRef.current); markerRef.current = null; }
      if (pulseRef.current) { viewer.entities.remove(pulseRef.current); pulseRef.current = null; }
    };

    return () => {
      cancelled = true;
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      clickHandlerRef.current?.destroy();
      clickHandlerRef.current = null;
      removeMarker();
    };
  }, [viewer, phase, setPhase, setAppReady]);

  if (phase !== "globe") return null;

  return (
    <div
      style={{
        position: "fixed",
        bottom: 60,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 1000,
        color: "rgba(255,255,255,0.75)",
        fontSize: 14,
        fontFamily: "Poppins, system-ui, sans-serif",
        letterSpacing: "0.5px",
        padding: "8px 24px",
        background: "rgba(13,17,23,0.7)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        border: "1px solid rgba(0,212,170,0.3)",
        borderRadius: 20,
        pointerEvents: "none",
        animation: "globeHintPulse 2s ease-in-out infinite",
      }}
    >
      Click <span style={{ color: "#00D4AA", fontWeight: 600 }}>Dubai</span> to explore
    </div>
  );
}
