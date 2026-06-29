import { useEffect, useRef, useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { useVenueStore } from "../../store/venueStore";
import { useScenarioStore } from "../../store/scenarioStore";
import { SCHEME_COLORS } from "../../types";

const fmtK = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M` : `${(n / 1_000).toFixed(0)}K`);

/**
 * Compact analytics card anchored in 3D above the HOVERED landmark — projected
 * to screen each frame so it tracks the camera. When a scenario projection is
 * active it also shows the predicted figure for the current month.
 */
export function LandmarkCharts3D({ viewer }: { viewer: any }) {
  const landmark = useVenueStore((s) => s.hoveredLandmark);
  const activeLandmark = useVenueStore((s) => s.activeLandmark);
  const phase = useVenueStore((s) => s.phase);
  const projFactor = useScenarioStore((s) => s.projFactor);
  const cardRef = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(false);

  // Hide hover card when a landmark is selected (right panel takes over).
  const showCard = landmark && !activeLandmark;

  useEffect(() => {
    if (!viewer || viewer.isDestroyed() || !showCard || phase !== "aerial") {
      setOnScreen(false);
      return;
    }
    const C = window.Cesium;
    const scene = viewer.scene;
    const worldPos = C.Cartesian3.fromDegrees(
      landmark!.lng,
      landmark!.lat,
      Math.max(landmark!.heightM + 12, 35),
    );
    const occluder = new C.EllipsoidalOccluder(scene.globe.ellipsoid);

    const update = () => {
      const card = cardRef.current;
      if (!card) return;
      occluder.cameraPosition = scene.camera.positionWC;
      const visible = occluder.isPointVisible(worldPos);
      const win = C.SceneTransforms.worldToWindowCoordinates
        ? C.SceneTransforms.worldToWindowCoordinates(scene, worldPos)
        : C.SceneTransforms.wgs84ToWindowCoordinates(scene, worldPos);
      if (!visible || !win) { card.style.display = "none"; return; }

      const pad = 12;
      const gap = 22;
      const w = card.offsetWidth;
      const h = card.offsetHeight;
      // Place panel to the left of the pin so 3D bars (north/east of pin) stay clear.
      let left = win.x - w - gap;
      let top = win.y - h * 0.45;
      left = Math.max(pad, Math.min(left, window.innerWidth - w - pad));
      top = Math.max(pad, Math.min(top, window.innerHeight - h - pad));

      card.style.display = "block";
      card.style.left = `${left}px`;
      card.style.top = `${top}px`;
    };

    setOnScreen(true);
    update();
    const remove = scene.postRender.addEventListener(update);
    return () => { remove(); };
  }, [viewer, landmark, showCard, phase]);

  if (!showCard || phase !== "aerial" || !onScreen) return null;

  const payData = Object.entries(landmark.paymentBreakdown)
    .map(([name, pct]) => ({ name, pct }))
    .filter((d) => d.pct > 0);
  const avg = Math.round(landmark.totalSpend / landmark.txCount);
  const predicting = projFactor && Math.abs(projFactor - 1) > 0.005;
  const predSpend = landmark.totalSpend * projFactor;
  const predTx = Math.round(landmark.txCount * projFactor);

  return (
    <div
      ref={cardRef}
      className="glass-panel pointer-events-none"
      style={{ position: "fixed", zIndex: 30, width: 198, padding: "9px 11px", borderTop: "2px solid #00D4AA" }}
    >
      <div className="mb-1 truncate text-[11px] font-bold text-white">{landmark.name}</div>
      <div className="flex items-center gap-2">
        <div className="h-[56px] w-[56px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={payData} dataKey="pct" innerRadius={13} outerRadius={25} paddingAngle={2} strokeWidth={0}>
                {payData.map((d) => <Cell key={d.name} fill={SCHEME_COLORS[d.name] ?? "#607D8B"} />)}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="text-gray-400">Spend</span>
            <span className="font-bold text-white">AED {fmtK(landmark.totalSpend)}</span>
          </div>
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="text-gray-400">Txns</span>
            <span className="font-semibold text-gray-200">{landmark.txCount.toLocaleString()}</span>
          </div>
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="text-gray-400">Avg</span>
            <span className="font-semibold text-gray-200">AED {avg.toLocaleString()}</span>
          </div>
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="text-gray-400">★</span>
            <span className="font-semibold text-amber-400">{landmark.starRating.toFixed(1)}</span>
          </div>
        </div>
      </div>
      {predicting && (
        <div className="mt-1.5 border-t border-[#00D4AA]/30 pt-1.5">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-[#00D4AA]">Projected</div>
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="text-gray-400">Spend</span>
            <span className="font-bold text-[#00D4AA]">AED {fmtK(predSpend)}</span>
          </div>
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="text-gray-400">Txns</span>
            <span className="font-semibold text-[#00D4AA]">{predTx.toLocaleString()}</span>
          </div>
        </div>
      )}
    </div>
  );
}
