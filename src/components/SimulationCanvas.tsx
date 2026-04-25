import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { SimulationSettings, SimulationStatus } from "../App";
import {
  createPursuitState,
  stepPursuit,
  type PursuitState,
} from "../sim/cyclicPursuit";
import { boundsOf, type Bounds2, type Vector2 } from "../sim/vector";

interface SimulationCanvasProps {
  readonly canvasRef: RefObject<HTMLCanvasElement | null>;
  readonly isPlaying: boolean;
  readonly resetSignal: number;
  readonly settings: SimulationSettings;
  readonly onStatusChange: (status: SimulationStatus) => void;
}

interface Camera {
  readonly scale: number;
  readonly offsetX: number;
  readonly offsetY: number;
}

const CONVERGENCE_RADIUS = 0.012;
const INITIAL_RADIUS = 1;
const PARTICLE_RADIUS = 5;
const COLORS = [
  "#d84a4a",
  "#2563eb",
  "#0f9f6e",
  "#d97706",
  "#7c3aed",
  "#0891b2",
  "#be185d",
  "#4d7c0f",
  "#9333ea",
  "#c2410c",
  "#0f766e",
  "#52525b",
];

const copyTrailsFromState = (state: PursuitState): Vector2[][] =>
  state.positions.map((position) => [position]);

const flattenPoints = (groups: readonly (readonly Vector2[])[]): Vector2[] =>
  groups.flatMap((group) => [...group]);

const clampPositive = (value: number, fallback: number): number =>
  Number.isFinite(value) && value > 0 ? value : fallback;

const fitCamera = (bounds: Bounds2, width: number, height: number): Camera => {
  const rangeX = Math.max(bounds.maxX - bounds.minX, 0.2);
  const rangeY = Math.max(bounds.maxY - bounds.minY, 0.2);
  const padding = Math.min(width, height) * 0.12;
  const drawableWidth = Math.max(width - padding * 2, 1);
  const drawableHeight = Math.max(height - padding * 2, 1);
  const scale = Math.min(drawableWidth / rangeX, drawableHeight / rangeY);
  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;

  return {
    scale,
    offsetX: width / 2 - centerX * scale,
    offsetY: height / 2 + centerY * scale,
  };
};

const toScreen = (point: Vector2, camera: Camera): Vector2 => ({
  x: point.x * camera.scale + camera.offsetX,
  y: -point.y * camera.scale + camera.offsetY,
});

const drawPath = (
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  points: readonly Vector2[],
  strokeStyle: string,
  lineWidth: number,
): void => {
  if (points.length < 2) {
    return;
  }

  ctx.beginPath();
  points.forEach((point, index) => {
    const screenPoint = toScreen(point, camera);

    if (index === 0) {
      ctx.moveTo(screenPoint.x, screenPoint.y);
    } else {
      ctx.lineTo(screenPoint.x, screenPoint.y);
    }
  });
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
};

const drawInitialPolygon = (
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  points: readonly Vector2[],
): void => {
  if (points.length < 2) {
    return;
  }

  const closedPoints = [...points, points[0]];
  ctx.save();
  ctx.setLineDash([6, 6]);
  drawPath(ctx, camera, closedPoints, "#a1a1aa", 1.25);
  ctx.restore();
};

const drawConstructionLines = (
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  positions: readonly Vector2[],
): void => {
  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.strokeStyle = "#71717a";
  ctx.lineWidth = 1;

  positions.forEach((position, index) => {
    const target = positions[(index + 1) % positions.length];
    const start = toScreen(position, camera);
    const end = toScreen(target, camera);

    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  });
  ctx.restore();
};

const drawParticles = (
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  positions: readonly Vector2[],
  showLabels: boolean,
): void => {
  positions.forEach((position, index) => {
    const screenPoint = toScreen(position, camera);
    const color = COLORS[index % COLORS.length];

    ctx.beginPath();
    ctx.arc(screenPoint.x, screenPoint.y, PARTICLE_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    if (showLabels) {
      ctx.font = "600 12px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#18181b";
      ctx.fillText(`${index + 1}`, screenPoint.x, screenPoint.y - 16);
    }
  });
};

export function SimulationCanvas({
  canvasRef,
  isPlaying,
  resetSignal,
  settings,
  onStatusChange,
}: SimulationCanvasProps) {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<PursuitState>(
    createPursuitState({ count: settings.particleCount, radius: INITIAL_RADIUS }),
  );
  const trailsRef = useRef<Vector2[][]>(copyTrailsFromState(stateRef.current));
  const settingsRef = useRef(settings);
  const isPlayingRef = useRef(isPlaying);
  const accumulatorRef = useRef(0);
  const [canvasSize, setCanvasSize] = useState({ width: 960, height: 640 });

  const particleCount = settings.particleCount;

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  const resetSimulation = useMemo(
    () => (): void => {
      const nextState = createPursuitState({ count: particleCount, radius: INITIAL_RADIUS });
      stateRef.current = nextState;
      trailsRef.current = copyTrailsFromState(nextState);
      accumulatorRef.current = 0;
      onStatusChange({ time: 0, converged: false });
    },
    [particleCount, onStatusChange],
  );

  useEffect(() => {
    resetSimulation();
  }, [resetSimulation, resetSignal]);

  useEffect(() => {
    const shell = shellRef.current;

    if (shell === null) {
      return;
    }

    const observer = new ResizeObserver(([entry]) => {
      const rect = entry.contentRect;
      setCanvasSize({
        width: Math.max(320, rect.width),
        height: Math.max(360, rect.height),
      });
    });

    observer.observe(shell);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (canvas === null) {
      return;
    }

    const ctx = canvas.getContext("2d");

    if (ctx === null) {
      return;
    }

    let animationFrame = 0;
    let lastTime = performance.now();

    const draw = (): void => {
      const state = stateRef.current;
      const activeSettings = settingsRef.current;
      const width = canvasSize.width;
      const height = canvasSize.height;
      const devicePixelRatio = window.devicePixelRatio || 1;

      canvas.width = Math.round(width * devicePixelRatio);
      canvas.height = Math.round(height * devicePixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);

      const boundsPoints = flattenPoints([
        state.initialPositions,
        state.positions,
        ...trailsRef.current,
      ]);
      const camera = fitCamera(boundsOf(boundsPoints), width, height);

      drawInitialPolygon(ctx, camera, state.initialPositions);

      if (activeSettings.showTrails) {
        trailsRef.current.forEach((trail, index) => {
          const visibleTrail = activeSettings.fullTrail
            ? trail
            : trail.slice(-activeSettings.trailLength);
          drawPath(ctx, camera, visibleTrail, COLORS[index % COLORS.length], 2.2);
        });
      }

      if (activeSettings.showConstructionLines) {
        drawConstructionLines(ctx, camera, state.positions);
      }

      drawParticles(ctx, camera, state.positions, activeSettings.showLabels);
    };

    const appendTrailPoint = (positions: readonly Vector2[]): void => {
      const activeSettings = settingsRef.current;

      positions.forEach((position, index) => {
        trailsRef.current[index].push(position);

        if (!activeSettings.fullTrail) {
          const maxSamples = activeSettings.trailLength + 1;

          if (trailsRef.current[index].length > maxSamples) {
            trailsRef.current[index] = trailsRef.current[index].slice(-maxSamples);
          }
        }
      });
    };

    const tick = (now: number): void => {
      const elapsedSeconds = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      if (isPlayingRef.current && !stateRef.current.stopped) {
        const activeSettings = settingsRef.current;
        const dt = clampPositive(activeSettings.timeStep, 0.016);
        accumulatorRef.current += elapsedSeconds * activeSettings.simulationSpeed;

        let steps = 0;
        while (accumulatorRef.current >= dt && steps < 240 && !stateRef.current.stopped) {
          stateRef.current = stepPursuit(stateRef.current, {
            dt,
            particleSpeed: activeSettings.particleSpeed,
            convergenceRadius: CONVERGENCE_RADIUS,
            integrator: "rk4",
          });
          appendTrailPoint(stateRef.current.positions);
          accumulatorRef.current -= dt;
          steps += 1;
        }

        if (steps === 240) {
          accumulatorRef.current = 0;
        }
      }

      draw();
      onStatusChange({
        time: stateRef.current.time,
        converged: stateRef.current.converged,
      });
      animationFrame = window.requestAnimationFrame(tick);
    };

    animationFrame = window.requestAnimationFrame(tick);

    return () => window.cancelAnimationFrame(animationFrame);
  }, [canvasRef, canvasSize, onStatusChange]);

  return (
    <section className="simulation-panel" aria-label="Cyclic pursuit visualization">
      <div ref={shellRef} className="canvas-shell">
        <canvas ref={canvasRef} aria-label="Animated cyclic pursuit simulation" />
      </div>
    </section>
  );
}
