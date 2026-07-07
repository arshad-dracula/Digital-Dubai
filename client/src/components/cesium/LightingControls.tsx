import { useEffect, useState } from "react";
import type { LightingSettings } from "../../data/lighting_config";
import {
  LIGHTING_VIEW_LABELS,
  type LightingViewKey,
} from "../../data/lighting_config";
import { useLightingStore, useEditLightingSettings } from "../../store/lightingStore";

const mono: React.CSSProperties = { fontFamily: "ui-monospace, monospace" };
const sectionTitle: React.CSSProperties = {
  fontSize: 10,
  fontWeight: 700,
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  color: "#475569",
  margin: "12px 0 6px",
};
const row: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  marginBottom: 5,
};
const label: React.CSSProperties = { flex: 1, color: "#94a3b8", fontSize: 11 };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={sectionTitle}>{title}</div>
      {children}
    </div>
  );
}

function Toggle({
  id,
  label: text,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label style={{ ...row, cursor: "pointer" }}>
      <span style={label}>{text}</span>
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function Slider({
  id,
  label: text,
  value,
  min,
  max,
  step,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <div style={row}>
      <span style={label}>{text}</span>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ flex: 2, accentColor: "#00d4aa" }}
      />
      <span style={{ width: 44, textAlign: "right", color: "#38bdf8", fontSize: 10 }}>{value}</span>
    </div>
  );
}

function Select({
  id,
  label: text,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  options: { value: number; label: string }[];
  onChange: (v: number) => void;
}) {
  return (
    <div style={row}>
      <span style={label}>{text}</span>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{
          flex: 1,
          background: "#0f172a",
          border: "1px solid #334155",
          borderRadius: 4,
          color: "#e2e8f0",
          padding: "3px 6px",
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

const footerBtn: React.CSSProperties = {
  flex: 1,
  padding: "6px 0",
  borderRadius: 5,
  fontSize: 11,
  border: "1px solid #334155",
  background: "#1e293b",
  color: "#94a3b8",
  cursor: "pointer",
};

const VIEWS: LightingViewKey[] = ["globe", "aerial", "cluster"];

function ViewTabs() {
  const editView = useLightingStore((s) => s.editView);
  const sceneView = useLightingStore((s) => s.sceneView);
  const setEditView = useLightingStore((s) => s.setEditView);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 10 }}>
      <div style={{ display: "flex", gap: 4 }}>
        {VIEWS.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setEditView(v)}
            style={{
              flex: 1,
              padding: "6px 4px",
              borderRadius: 5,
              fontSize: 10,
              fontWeight: 600,
              border: `1px solid ${editView === v ? "#00d4aa" : "#334155"}`,
              background: editView === v ? "rgba(0,212,170,0.15)" : "#0f172a",
              color: editView === v ? "#00d4aa" : "#94a3b8",
              cursor: "pointer",
              ...mono,
            }}
          >
            {LIGHTING_VIEW_LABELS[v].replace(" View", "")}
          </button>
        ))}
      </div>
      <div style={{ fontSize: 10, color: sceneView === editView ? "#4ade80" : "#64748b", ...mono }}>
        {sceneView === editView
          ? "● Live — edits apply to the scene now"
          : `○ Editing preset only (scene: ${LIGHTING_VIEW_LABELS[sceneView]})`}
      </div>
    </div>
  );
}

function ColorGradingCopyRow() {
  const editView = useLightingStore((s) => s.editView);
  const copyColorGrading = useLightingStore((s) => s.copyColorGrading);
  const [fromView, setFromView] = useState<LightingViewKey>(editView);
  const [toView, setToView] = useState<LightingViewKey>(
    editView === "globe" ? "aerial" : editView === "aerial" ? "cluster" : "globe",
  );

  useEffect(() => {
    setFromView(editView);
  }, [editView]);

  const selectStyle: React.CSSProperties = {
    flex: 1,
    minWidth: 0,
    background: "#0f172a",
    border: "1px solid #334155",
    borderRadius: 4,
    color: "#e2e8f0",
    padding: "4px 6px",
    fontSize: 10,
    ...mono,
  };

  const labelShort = (v: LightingViewKey) => LIGHTING_VIEW_LABELS[v].replace(" View", "");

  return (
    <div style={{ marginBottom: 12 }}>
      <div style={sectionTitle}>Copy Color Grading</div>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <select
          value={fromView}
          onChange={(e) => setFromView(e.target.value as LightingViewKey)}
          style={selectStyle}
          aria-label="Copy color grading from"
        >
          {VIEWS.map((v) => (
            <option key={v} value={v}>
              {labelShort(v)}
            </option>
          ))}
        </select>
        <span style={{ color: "#64748b", fontSize: 11, flexShrink: 0 }}>→</span>
        <select
          value={toView}
          onChange={(e) => setToView(e.target.value as LightingViewKey)}
          style={selectStyle}
          aria-label="Copy color grading to"
        >
          {VIEWS.map((v) => (
            <option key={v} value={v}>
              {labelShort(v)}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={fromView === toView}
          onClick={() => copyColorGrading(fromView, toView)}
          style={{
            ...footerBtn,
            flex: "0 0 auto",
            padding: "6px 10px",
            borderColor: fromView === toView ? "#334155" : "#0d9488",
            color: fromView === toView ? "#64748b" : "#5eead4",
            cursor: fromView === toView ? "not-allowed" : "pointer",
          }}
        >
          Copy
        </button>
      </div>
      <div style={{ marginTop: 4, fontSize: 9, color: "#64748b", lineHeight: 1.4 }}>
        Basemap grade, whole-scene grade, OSM tints, bloom / AO / vignette
      </div>
    </div>
  );
}

function LightingFields({ settings, editView }: { settings: LightingSettings; editView: LightingViewKey }) {
  const updatePreset = useLightingStore((s) => s.updatePreset);
  const prefix = `lc_${editView}_`;
  const patch = (key: keyof LightingSettings) => (v: number | boolean) =>
    updatePreset({ [key]: v } as Partial<LightingSettings>);

  return (
    <>
      <Section title="Toggles">
        <Toggle id={`${prefix}enableLighting`} label="Enable Lighting" checked={settings.enableLighting} onChange={patch("enableLighting")} />
        <Toggle id={`${prefix}atmosphere`} label="Show Atmosphere" checked={settings.atmosphere} onChange={patch("atmosphere")} />
        <Toggle id={`${prefix}groundAtmo`} label="Ground Atmosphere" checked={settings.groundAtmosphere} onChange={patch("groundAtmosphere")} />
        <Toggle id={`${prefix}fog`} label="Fog" checked={settings.fog} onChange={patch("fog")} />
        <Toggle id={`${prefix}shadows`} label="Shadows" checked={settings.shadows} onChange={patch("shadows")} />
        <Toggle id={`${prefix}fxaa`} label="FXAA" checked={settings.fxaa} onChange={patch("fxaa")} />
        <Toggle id={`${prefix}hdr`} label="HDR" checked={settings.hdr} onChange={patch("hdr")} />
        <Toggle id={`${prefix}depthTest`} label="Depth Test Terrain" checked={settings.depthTest} onChange={patch("depthTest")} />
        <Toggle id={`${prefix}waterMask`} label="Water Mask (animated water)" checked={settings.waterMask} onChange={patch("waterMask")} />
      </Section>

      <Section title="Performance">
        <Select
          id={`${prefix}msaa`}
          label="MSAA Samples"
          value={settings.msaa}
          options={[
            { value: 1, label: "1×" },
            { value: 2, label: "2×" },
            { value: 4, label: "4×" },
            { value: 8, label: "8×" },
          ]}
          onChange={patch("msaa")}
        />
        <Slider id={`${prefix}renderScale`} label="Render Scale" value={settings.renderScale} min={0.5} max={2} step={0.05} onChange={patch("renderScale")} />
        <Slider id={`${prefix}fov`} label="Camera FOV °" value={settings.fov} min={20} max={120} step={1} onChange={patch("fov")} />
      </Section>

      <Section title="Sun">
        <Slider id={`${prefix}intensity`} label="Intensity" value={settings.intensity} min={0} max={10} step={0.1} onChange={patch("intensity")} />
        <Slider id={`${prefix}hour`} label="Hour UTC" value={settings.hour} min={0} max={23} step={1} onChange={patch("hour")} />
        <Slider id={`${prefix}month`} label="Month" value={settings.month} min={1} max={12} step={1} onChange={patch("month")} />
        <Slider id={`${prefix}sunAz`} label="Sun Azimuth °" value={settings.sunAz} min={0} max={360} step={1} onChange={patch("sunAz")} />
        <Slider id={`${prefix}sunEl`} label="Sun Elevation °" value={settings.sunEl} min={5} max={89} step={1} onChange={patch("sunEl")} />
      </Section>

      <Section title="Fog & Sky Haze">
        <Slider id={`${prefix}fogDensity`} label="Fog Density" value={settings.fogDensity} min={0} max={0.005} step={0.0001} onChange={patch("fogDensity")} />
        <Slider id={`${prefix}fogBright`} label="Fog Min Brightness" value={settings.fogBright} min={0} max={2} step={0.01} onChange={patch("fogBright")} />
        <Slider id={`${prefix}hazeHue`} label="Haze Hue" value={settings.hazeHue} min={-1} max={1} step={0.01} onChange={patch("hazeHue")} />
        <Slider id={`${prefix}hazeSat`} label="Haze Saturation" value={settings.hazeSat} min={-1} max={1} step={0.01} onChange={patch("hazeSat")} />
        <Slider id={`${prefix}hazeBright`} label="Haze Brightness" value={settings.hazeBright} min={-1} max={1} step={0.01} onChange={patch("hazeBright")} />
      </Section>

      <Section title="Basemap Color Grading">
        <Slider id={`${prefix}globeBright`} label="Brightness" value={settings.globeBright} min={0} max={3} step={0.01} onChange={patch("globeBright")} />
        <Slider id={`${prefix}contrast`} label="Contrast" value={settings.contrast} min={0} max={3} step={0.01} onChange={patch("contrast")} />
        <Slider id={`${prefix}tintR`} label="Red Tint" value={settings.tintR} min={-100} max={100} step={1} onChange={patch("tintR")} />
        <Slider id={`${prefix}tintG`} label="Green Tint" value={settings.tintG} min={-100} max={100} step={1} onChange={patch("tintG")} />
        <Slider id={`${prefix}tintB`} label="Blue Tint" value={settings.tintB} min={-100} max={100} step={1} onChange={patch("tintB")} />
        <Slider id={`${prefix}saturation`} label="Saturation" value={settings.saturation} min={0} max={3} step={0.01} onChange={patch("saturation")} />
        <Slider id={`${prefix}gamma`} label="Gamma" value={settings.gamma} min={0.2} max={3} step={0.01} onChange={patch("gamma")} />
      </Section>

      <Section title="Whole Scene Color Grade">
        <Slider id={`${prefix}sceneBright`} label="Brightness" value={settings.sceneBright} min={-0.5} max={0.5} step={0.01} onChange={patch("sceneBright")} />
        <Slider id={`${prefix}sceneContrast`} label="Contrast" value={settings.sceneContrast} min={0} max={3} step={0.01} onChange={patch("sceneContrast")} />
        <Slider id={`${prefix}sceneSat`} label="Saturation" value={settings.sceneSat} min={0} max={3} step={0.01} onChange={patch("sceneSat")} />
        <Slider id={`${prefix}sceneGamma`} label="Gamma" value={settings.sceneGamma} min={0.2} max={3} step={0.01} onChange={patch("sceneGamma")} />
        <Slider id={`${prefix}sceneR`} label="Scene R" value={settings.sceneR} min={-100} max={100} step={1} onChange={patch("sceneR")} />
        <Slider id={`${prefix}sceneG`} label="Scene G" value={settings.sceneG} min={-100} max={100} step={1} onChange={patch("sceneG")} />
        <Slider id={`${prefix}sceneB`} label="Scene B" value={settings.sceneB} min={-100} max={100} step={1} onChange={patch("sceneB")} />
      </Section>

      <Section title="OSM Buildings Color">
        <Slider id={`${prefix}osmR`} label="R" value={settings.osmR} min={0} max={255} step={1} onChange={patch("osmR")} />
        <Slider id={`${prefix}osmG`} label="G" value={settings.osmG} min={0} max={255} step={1} onChange={patch("osmG")} />
        <Slider id={`${prefix}osmB`} label="B" value={settings.osmB} min={0} max={255} step={1} onChange={patch("osmB")} />
      </Section>

      <Section title="OSM Shadow & Ambient">
        <Slider id={`${prefix}osmBrightness`} label="Building Brightness" value={settings.osmBrightness} min={0} max={3} step={0.01} onChange={patch("osmBrightness")} />
        <Slider id={`${prefix}osmShadowBright`} label="Shadow Brightness" value={settings.osmShadowBright} min={0} max={5} step={0.01} onChange={patch("osmShadowBright")} />
        <Slider id={`${prefix}osmShadowR`} label="Shadow Tint R" value={settings.osmShadowR} min={0} max={255} step={1} onChange={patch("osmShadowR")} />
        <Slider id={`${prefix}osmShadowG`} label="Shadow Tint G" value={settings.osmShadowG} min={0} max={255} step={1} onChange={patch("osmShadowG")} />
        <Slider id={`${prefix}osmShadowB`} label="Shadow Tint B" value={settings.osmShadowB} min={0} max={255} step={1} onChange={patch("osmShadowB")} />
      </Section>

      <Section title="Clouds">
        <Toggle id={`${prefix}clouds`} label="Enable Clouds" checked={settings.clouds} onChange={patch("clouds")} />
        <Slider id={`${prefix}cloudCoverage`} label="Coverage %" value={settings.cloudCoverage} min={0} max={100} step={1} onChange={patch("cloudCoverage")} />
        <Slider id={`${prefix}cloudAlt`} label="Altitude m" value={settings.cloudAlt} min={500} max={8000} step={50} onChange={patch("cloudAlt")} />
      </Section>

      <Section title="Post Processing">
        <Toggle id={`${prefix}bloom`} label="Bloom" checked={settings.bloom} onChange={patch("bloom")} />
        <Slider id={`${prefix}bloomInt`} label="Bloom Intensity" value={settings.bloomInt} min={0} max={2} step={0.01} onChange={patch("bloomInt")} />
        <Toggle id={`${prefix}ao`} label="Ambient Occlusion" checked={settings.ao} onChange={patch("ao")} />
        <Slider id={`${prefix}aoInt`} label="AO Intensity" value={settings.aoInt} min={0} max={2} step={0.01} onChange={patch("aoInt")} />
        <Toggle id={`${prefix}vignette`} label="Vignette" checked={settings.vignette} onChange={patch("vignette")} />
        <Slider id={`${prefix}vignetteInt`} label="Vignette Intensity" value={settings.vignetteInt} min={0} max={2} step={0.01} onChange={patch("vignetteInt")} />
        <Slider id={`${prefix}vignetteSoft`} label="Vignette Softness" value={settings.vignetteSoft} min={0.05} max={1} step={0.01} onChange={patch("vignetteSoft")} />
      </Section>
    </>
  );
}

export function LightingControls({ compact }: { compact?: boolean }) {
  const editView = useLightingStore((s) => s.editView);
  const settings = useEditLightingSettings();
  const copyInfo = useLightingStore((s) => s.copyInfo);
  const saveToLocalStorage = useLightingStore((s) => s.saveToLocalStorage);
  const copyConfig = useLightingStore((s) => s.copyConfig);
  const resetToDefaults = useLightingStore((s) => s.resetToDefaults);
  const loadFromLocalStorage = useLightingStore((s) => s.loadFromLocalStorage);

  return (
    <div style={compact ? undefined : { maxHeight: "50vh", overflowY: "auto", paddingRight: 4 }}>
      <ViewTabs />
      <ColorGradingCopyRow />
      <LightingFields settings={settings} editView={editView} />
      <div style={{ display: "flex", gap: 6, marginTop: 14, flexWrap: "wrap" }}>
        <button type="button" onClick={() => saveToLocalStorage()} style={footerBtn}>Save</button>
        <button type="button" onClick={() => loadFromLocalStorage()} style={footerBtn}>Reload</button>
        <button type="button" onClick={() => copyConfig()} style={footerBtn}>Copy</button>
        <button type="button" onClick={() => resetToDefaults()} style={footerBtn}>Reset</button>
      </div>
      {copyInfo && (
        <div
          style={{
            marginTop: 10,
            padding: 8,
            background: "#0f172a",
            borderRadius: 6,
            fontSize: 10,
            maxHeight: 120,
            overflow: "auto",
            whiteSpace: "pre-wrap",
            color: "#94a3b8",
            ...mono,
          }}
        >
          {copyInfo}
        </div>
      )}
    </div>
  );
}
