import { useFilterStore } from "../../store/filterStore";
import { useUIStore } from "../../store/uiStore";
import { useVenueStore } from "../../store/venueStore";
import { PinLayerIcon, HeatmapLayerIcon, MetroLayerIcon, Bars3DLayerIcon } from "./LayerIcons";
import { RIGHT_MENU_Z } from "./FilterSidebar";

const LAYER_ITEMS = [
  { key: "flags" as const, label: "Landmark pins", Icon: PinLayerIcon },
  { key: "heatmap" as const, label: "Heatmap overlay", Icon: HeatmapLayerIcon },
  { key: "metro" as const, label: "Dubai Metro lines", Icon: MetroLayerIcon },
  { key: "bars3d" as const, label: "3D bar graphs", Icon: Bars3DLayerIcon, clusterOnly: true },
];

export function LayersMenu({ topOffset = 56 }: { topOffset?: number }) {
  const open = useUIStore((s) => s.layersPanelOpen);
  const setLayersPanelOpen = useUIStore((s) => s.setLayersPanelOpen);
  const layers = useFilterStore((s) => s.layers);
  const toggleLayer = useFilterStore((s) => s.toggleLayer);
  const activeCluster = useVenueStore((s) => s.activeCluster);

  if (!open) return null;

  return (
    <aside
      className="pointer-events-auto flex flex-col overflow-hidden"
      style={{
        position: "fixed",
        top: topOffset,
        right: 16,
        bottom: 72,
        width: 272,
        zIndex: RIGHT_MENU_Z,
      }}
    >
      <div
        className="flex h-full flex-col rounded-2xl border border-white/10 shadow-2xl"
        style={{ background: "rgba(43, 40, 38, 0.96)" }}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <h2 className="text-sm font-bold text-[#00C292]">Layers</h2>
          <button
            type="button"
            onClick={() => setLayersPanelOpen(false)}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 hover:bg-white/10 hover:text-white"
            aria-label="Close layers"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto p-3">
          {LAYER_ITEMS.map(({ key, label, Icon, clusterOnly }) => {
            const active = layers[key];
            const disabled = clusterOnly && !activeCluster;
            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={() => !disabled && toggleLayer(key)}
                title={disabled ? "Select a cluster to use 3D bar graphs" : undefined}
                className={`mb-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs transition-colors ${
                  disabled
                    ? "cursor-not-allowed text-gray-600"
                    : active
                      ? "bg-[#00C292]/15 text-[#00C292]"
                      : "text-gray-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center">
                  <Icon />
                </span>
                <span className="flex-1">{label}</span>
                {disabled && (
                  <span className="text-[9px] text-gray-600">cluster</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
