# LANGOTIAS — 3D Campus Rush (React + Three.js)

A beginner-commented 3D campus rush game built with **React**, **Vite**, and **Three.js (r188)**.

## Quick Start

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

## Production Build

```bash
npm run build
npm run preview
```

## Project Structure

- `src/App.jsx` — Root React component connecting the 3D engine to HUD overlays.
- `src/components/` — Reusable UI components (`HudOverlay`, `TouchControls`, `EndModal`, `StatusBanner`).
- `src/game/campusLayout.js` — Campus coordinates (`CAMPUS`), collisions, stealth cover, and walkable floor/stair surfaces.
- `src/game/texturesAndMaterials.js` — Procedural HDRI sky, Color Grading shader, canvas textures, and PBR materials.
- `src/game/worldBuilders.js` — Roads, sandstone gates, campus blocks (including walkable 6-level Block C), and campus details.
- `src/game/fxAndAtmosphere.js` — Planar mirror reflectors, volumetric sunbeams/mist, and dust/footstep particles.
- `src/game/characters.js` — Student hero, guards, patrolling NPC students, Bunty, and Prof. Sharma.
- `src/game/minimap.js` — Live 2D mini-map canvas renderer and zone/compass helpers.
- `src/game/LangotiasGameEngine.js` — Main Three.js game loop, camera, stealth/quest progression, and clean React unmount disposal.

## Controls

- **W A S D / Arrow Keys**: Walk
- **Shift**: Sprint
- **Space**: Jump
- **Mouse Drag / Scroll**: Orbit & zoom third-person camera
- **E**: Interact (ring Chai Bell near gates, talk to Bunty, grab Chai Boost)
- **R**: Restart run
