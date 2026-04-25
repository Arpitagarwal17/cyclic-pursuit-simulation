import {
  add,
  average,
  distance,
  normalize,
  scale,
  subtract,
  vector,
  type Vector2,
} from "./vector";

export type Integrator = "euler" | "rk4";

export interface PursuitInitialOptions {
  readonly count: number;
  readonly radius?: number;
  readonly rotationRadians?: number;
}

export interface PursuitState {
  readonly time: number;
  readonly positions: readonly Vector2[];
  readonly initialPositions: readonly Vector2[];
  readonly converged: boolean;
  readonly stopped: boolean;
}

export interface PursuitStepOptions {
  readonly dt: number;
  readonly particleSpeed: number;
  readonly convergenceRadius: number;
  readonly integrator?: Integrator;
}

const MIN_TARGET_DISTANCE = 1e-9;

export const createRegularPolygon = ({
  count,
  radius = 1,
  rotationRadians = -Math.PI / 2,
}: PursuitInitialOptions): Vector2[] => {
  if (!Number.isInteger(count) || count < 3) {
    throw new Error("Cyclic pursuit requires at least three particles.");
  }

  return Array.from({ length: count }, (_, index) => {
    const angle = rotationRadians + (index / count) * Math.PI * 2;
    return vector(Math.cos(angle) * radius, Math.sin(angle) * radius);
  });
};

export const createPursuitState = (options: PursuitInitialOptions): PursuitState => {
  const initialPositions = createRegularPolygon(options);

  return {
    time: 0,
    positions: initialPositions.map((point) => vector(point.x, point.y)),
    initialPositions,
    converged: false,
    stopped: false,
  };
};

export const hasConverged = (
  positions: readonly Vector2[],
  convergenceRadius: number,
): boolean => {
  const center = average(positions);
  return positions.every((position) => distance(position, center) <= convergenceRadius);
};

const derivatives = (
  positions: readonly Vector2[],
  particleSpeed: number,
): Vector2[] =>
  positions.map((position, index) => {
    const target = positions[(index + 1) % positions.length];
    const offset = subtract(target, position);

    if (distance(position, target) <= MIN_TARGET_DISTANCE) {
      return vector(0, 0);
    }

    return scale(normalize(offset), particleSpeed);
  });

const addScaled = (
  positions: readonly Vector2[],
  velocities: readonly Vector2[],
  amount: number,
): Vector2[] =>
  positions.map((position, index) => add(position, scale(velocities[index], amount)));

const eulerStep = (
  positions: readonly Vector2[],
  dt: number,
  particleSpeed: number,
): Vector2[] => addScaled(positions, derivatives(positions, particleSpeed), dt);

const rk4Step = (
  positions: readonly Vector2[],
  dt: number,
  particleSpeed: number,
): Vector2[] => {
  const k1 = derivatives(positions, particleSpeed);
  const k2 = derivatives(addScaled(positions, k1, dt / 2), particleSpeed);
  const k3 = derivatives(addScaled(positions, k2, dt / 2), particleSpeed);
  const k4 = derivatives(addScaled(positions, k3, dt), particleSpeed);

  // RK4 samples the velocity field four times and blends those samples. This
  // keeps the inward spiral smooth even when the animation frame rate varies.
  return positions.map((position, index) => {
    const weightedVelocity = scale(
      add(add(k1[index], scale(k2[index], 2)), add(scale(k3[index], 2), k4[index])),
      1 / 6,
    );

    return add(position, scale(weightedVelocity, dt));
  });
};

export const stepPursuit = (
  state: PursuitState,
  options: PursuitStepOptions,
): PursuitState => {
  if (state.stopped || hasConverged(state.positions, options.convergenceRadius)) {
    return {
      ...state,
      converged: true,
      stopped: true,
    };
  }

  const integrator = options.integrator ?? "rk4";
  const nextPositions =
    integrator === "euler"
      ? eulerStep(state.positions, options.dt, options.particleSpeed)
      : rk4Step(state.positions, options.dt, options.particleSpeed);
  const converged = hasConverged(nextPositions, options.convergenceRadius);

  return {
    ...state,
    time: state.time + options.dt,
    positions: nextPositions,
    converged,
    stopped: converged,
  };
};
