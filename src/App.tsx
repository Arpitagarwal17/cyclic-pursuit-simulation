import { useCallback, useRef, useState } from "react";
import { Controls } from "./components/Controls";
import { SimulationCanvas } from "./components/SimulationCanvas";

export interface SimulationSettings {
  readonly particleCount: number;
  readonly simulationSpeed: number;
  readonly particleSpeed: number;
  readonly timeStep: number;
  readonly showTrails: boolean;
  readonly fullTrail: boolean;
  readonly trailLength: number;
  readonly showConstructionLines: boolean;
  readonly showLabels: boolean;
}

export interface SimulationStatus {
  readonly time: number;
  readonly converged: boolean;
}

const defaultSettings: SimulationSettings = {
  particleCount: 3,
  simulationSpeed: 1,
  particleSpeed: 0.28,
  timeStep: 0.008,
  showTrails: true,
  fullTrail: true,
  trailLength: 900,
  showConstructionLines: true,
  showLabels: true,
};

function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [settings, setSettings] = useState<SimulationSettings>(defaultSettings);
  const [isPlaying, setIsPlaying] = useState(true);
  const [resetSignal, setResetSignal] = useState(0);
  const [status, setStatus] = useState<SimulationStatus>({
    time: 0,
    converged: false,
  });

  const handleReset = (): void => {
    setResetSignal((value) => value + 1);
    setIsPlaying(false);
  };

  const handleDownloadPng = (): void => {
    const canvas = canvasRef.current;

    if (canvas === null) {
      return;
    }

    const link = document.createElement("a");
    link.download = `cyclic-pursuit-${settings.particleCount}-particles.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handleStatusChange = useCallback((nextStatus: SimulationStatus): void => {
    setStatus((currentStatus) => {
      if (
        currentStatus.converged === nextStatus.converged &&
        Math.abs(currentStatus.time - nextStatus.time) < 0.01
      ) {
        return currentStatus;
      }

      return nextStatus;
    });
  }, []);

  const handleSettingsChange = (nextSettings: SimulationSettings): void => {
    const particleCountChanged = nextSettings.particleCount !== settings.particleCount;
    setSettings(nextSettings);

    if (particleCountChanged) {
      setResetSignal((value) => value + 1);
      setIsPlaying(true);
    }
  };

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">Classic cyclic pursuit</p>
          <h1>Particles chasing particles</h1>
        </div>
        <p>
          Each point moves at constant speed toward the next point. Equal speeds
          on a regular polygon create inward pursuit curves that meet near the
          center.
        </p>
      </header>

      <div className="workspace">
        <SimulationCanvas
          canvasRef={canvasRef}
          isPlaying={isPlaying}
          resetSignal={resetSignal}
          settings={settings}
          onStatusChange={handleStatusChange}
        />

        <div className="side-panel">
          <Controls
            isPlaying={isPlaying}
            settings={settings}
            status={status}
            onPlayPause={() => setIsPlaying((value) => !value)}
            onReset={handleReset}
            onDownloadPng={handleDownloadPng}
            onSettingsChange={handleSettingsChange}
          />

          <section className="explanation-panel" aria-label="Explanation">
            <h2>How it works</h2>
            <p>
              For N particles, particle i always chases particle (i + 1) mod N.
              The direction changes continuously, so straight-line pursuit turns
              into a smooth spiral.
            </p>
            <code>dp[i]/dt = speed[i] * normalize(p[(i+1) mod N] - p[i])</code>
            <p>
              The simulation uses RK4 integration and stops once all particles
              are within a small radius of their shared center.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}

export default App;
