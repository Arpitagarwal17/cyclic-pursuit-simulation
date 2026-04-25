# Cyclic Pursuit Simulation

An interactive Vite + React + TypeScript simulation of the classic cyclic pursuit problem.

Particles begin on the vertices of a regular polygon. Particle `i` chases particle `(i + 1) mod N` at constant speed, producing inward spiral-like pursuit curves.

```txt
dp[i]/dt = speed[i] * normalize(p[(i+1) mod N] - p[i])
```

The simulation engine lives in `src/sim` and is independent from the React UI. It uses RK4 integration by default and stops when all particles are within a small convergence radius of their shared center.

## Run locally

```bash
npm install
npm run dev
```

Then open the local URL printed by Vite.

## Build

```bash
npm run build
```

## Deploy on GitHub Pages

This repo includes a GitHub Actions workflow at `.github/workflows/deploy.yml`.

After pushing to GitHub:

1. Open the repository on GitHub.
2. Go to **Settings > Pages**.
3. Set **Build and deployment** to **GitHub Actions**.
4. Push to the `main` branch or run the workflow manually.

The workflow installs dependencies with `npm ci`, builds the app, and publishes `dist`.

## Controls

- Play and pause the animation.
- Reset particles to the initial regular polygon.
- Change the particle count from 3 to 12.
- Adjust simulation speed, particle speed, and integration time step.
- Toggle trails, full trail history, gray pursuit lines, and labels.
- Download the current canvas as a PNG.

Changing the particle count resets the simulation to a fresh regular polygon.
