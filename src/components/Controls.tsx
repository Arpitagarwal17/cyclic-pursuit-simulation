import type { SimulationSettings, SimulationStatus } from "../App";

interface ControlsProps {
  readonly isPlaying: boolean;
  readonly settings: SimulationSettings;
  readonly status: SimulationStatus;
  readonly onPlayPause: () => void;
  readonly onReset: () => void;
  readonly onDownloadPng: () => void;
  readonly onSettingsChange: (settings: SimulationSettings) => void;
}

interface SliderProps {
  readonly id: string;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly value: number;
  readonly suffix?: string;
  readonly disabled?: boolean;
  readonly formatValue?: (value: number) => string;
  readonly onChange: (value: number) => void;
}

const formatCompact = (value: number): string =>
  Number.isInteger(value) ? value.toString() : value.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");

function Slider({
  id,
  label,
  min,
  max,
  step,
  value,
  suffix = "",
  disabled = false,
  formatValue = formatCompact,
  onChange,
}: SliderProps) {
  return (
    <label className="control-row" htmlFor={id}>
      <span className="control-row__header">
        <span>{label}</span>
        <output htmlFor={id}>
          {formatValue(value)}
          {suffix}
        </output>
      </span>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
      />
    </label>
  );
}

interface ToggleProps {
  readonly label: string;
  readonly checked: boolean;
  readonly disabled?: boolean;
  readonly onChange: (checked: boolean) => void;
}

function Toggle({ label, checked, disabled = false, onChange }: ToggleProps) {
  return (
    <label className="toggle-row">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      <span>{label}</span>
    </label>
  );
}

export function Controls({
  isPlaying,
  settings,
  status,
  onPlayPause,
  onReset,
  onDownloadPng,
  onSettingsChange,
}: ControlsProps) {
  const updateSettings = (patch: Partial<SimulationSettings>): void => {
    onSettingsChange({ ...settings, ...patch });
  };

  return (
    <aside className="controls" aria-label="Simulation controls">
      <div className="button-row">
        <button type="button" className="primary-button" onClick={onPlayPause}>
          {isPlaying ? "Pause" : "Play"}
        </button>
        <button type="button" onClick={onReset}>
          Reset
        </button>
      </div>

      <div className="status-strip" aria-live="polite">
        <span>{status.converged ? "Converged" : isPlaying ? "Running" : "Paused"}</span>
        <span>t = {status.time.toFixed(2)}s</span>
      </div>

      <section className="control-group" aria-label="Model">
        <h2>Model</h2>
        <Slider
          id="particle-count"
          label="Particles"
          min={3}
          max={12}
          step={1}
          value={settings.particleCount}
          onChange={(particleCount) => updateSettings({ particleCount })}
        />
        <Slider
          id="particle-speed"
          label="Particle speed"
          min={0.05}
          max={1.2}
          step={0.05}
          value={settings.particleSpeed}
          onChange={(particleSpeed) => updateSettings({ particleSpeed })}
        />
        <Slider
          id="time-step"
          label="Time step"
          min={0.002}
          max={0.05}
          step={0.001}
          value={settings.timeStep}
          suffix="s"
          formatValue={(value) => value.toFixed(3)}
          onChange={(timeStep) => updateSettings({ timeStep })}
        />
        <Slider
          id="simulation-speed"
          label="Simulation speed"
          min={0.1}
          max={4}
          step={0.1}
          value={settings.simulationSpeed}
          suffix="x"
          formatValue={(value) => value.toFixed(1)}
          onChange={(simulationSpeed) => updateSettings({ simulationSpeed })}
        />
      </section>

      <section className="control-group" aria-label="View">
        <h2>View</h2>
        <Toggle
          label="Show trails"
          checked={settings.showTrails}
          onChange={(showTrails) => updateSettings({ showTrails })}
        />
        <Toggle
          label="Full trail"
          checked={settings.fullTrail}
          disabled={!settings.showTrails}
          onChange={(fullTrail) => updateSettings({ fullTrail })}
        />
        <Slider
          id="trail-length"
          label="Trail length"
          min={50}
          max={3000}
          step={50}
          value={settings.trailLength}
          disabled={!settings.showTrails || settings.fullTrail}
          onChange={(trailLength) => updateSettings({ trailLength })}
        />
        <Toggle
          label="Gray pursuit lines"
          checked={settings.showConstructionLines}
          onChange={(showConstructionLines) => updateSettings({ showConstructionLines })}
        />
        <Toggle
          label="Labels"
          checked={settings.showLabels}
          onChange={(showLabels) => updateSettings({ showLabels })}
        />
      </section>

      <button type="button" className="download-button" onClick={onDownloadPng}>
        Download PNG
      </button>
    </aside>
  );
}
