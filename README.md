# AMBER ALEMBIC

**AMBER ALEMBIC** is a 2D fantasy alchemy puzzle adventure built with HTML5 Canvas, ES6+ JavaScript, CSS3, LocalStorage, and procedural Web Audio synthesis.

Operate ancient fossilized amber-resin alembic mechanisms across six increasingly intricate cavern laboratories. Separate vapor fractions, manage flask temperatures, outmaneuver falling amber resin, and master clockwise gravity shifts to distill pure elixirs.

---

## Core Mechanics

- **Vapor Condensation & Fraction Separation**: Guide raw mixed vapor from Boilers (`SRC`) through Condensation Chambers (`C`) to purify or split Light Cyan (`CYAN`) and Heavy Amber (`AMBR`) fractions into matching Collection Flasks.
- **Clockwise Gravity Rotation**: Every **5th valid mechanism action** rotates cavern gravity 90° clockwise (`Down → Left → Up → Right → Down`), redirecting gravity-split condensation, sliding movable amber counterweights (`◆`), and altering resin drip trajectories.
- **Flask Temperature & Cooling**: Uncondensed vapor, geothermal heaters (`🔥`), and thermal conduits raise flask temperature (`26°C` ambient → `70°C` warning → `95°C` critical → `120°C` overheat failure). Engage Flow Regulators (`REG`) and Cooling Valves (`❄`) to keep vessels safe.
- **Falling & Hardened Resin**: Ceiling resin emitters drop amber resin along the current gravity vector. Hardened resin clogs conduits until dissolved by a Purge Valve (`CLR`) or bypassed.
- **Pressure Switches & Amber Gates**: Shift gravity to slide heavy counterweights onto Pressure Switches (`SW:A`) and unlock Amber Gates (`G:A`).
- **Eternal Alembic Core**: In the final chamber, stabilize and fill all flasks to `>=95%` purity, then ignite the Eternal Alembic Core (`CORE`).

---

## Six Playable Chambers

1. **Level 1 — The First Distillation** (`Easy`, `>=70%` purity): Learn mechanism rotation, directional valves, condensation, and flow control.
2. **Level 2 — The Resin Maze** (`Easy–Medium`, `>=75%` purity): Navigate around or purge hardened resin clogs while experiencing your first gravity shifts.
3. **Level 3 — The Twin Flask Experiment** (`Medium`, `>=80%` purity): Separate Cyan and Amber fractions simultaneously into dual cooled flasks within an action budget.
4. **Level 4 — The Rotating Abyss** (`Medium–Hard`, `>=85%` purity): Use a 5th-action gravity shift to slide an amber counterweight onto a pressure switch and unlock the main gate.
5. **Level 5 — The Overheated Sanctum** (`Hard`, `>=90%` purity): Manage geothermal furnaces, thermal conduits, cooling valves, and faster resin drips.
6. **Level 6 — The Eternal Alembic** (`Expert`, `>=95%` purity): Combine every mechanic—gravity-based fraction splitting, counterweight gates, resin purging, cooling, and Eternal Core activation.

---

## Controls

### Desktop
- **Left Click**: Select a mechanism; click the selected mechanism again to rotate or activate it.
- **Space**: Ignite / Pause vapor flow.
- **Arrow Keys + Enter**: Navigate grid selection and activate mechanisms.
- **H**: Request a tactical hint.
- **R**: Restart current chamber.
- **Esc**: Pause menu / close active modal.

### Mobile & Touch
- **Tap**: Select and rotate/activate mechanisms in a single responsive tap (`>=44×44px` touch targets, no hover dependence).
- **Bottom Action Bar**: Dedicated **Rotate / Toggle** and **Ignite Flow** buttons designed for portrait and landscape mobile screens.

---

## Project Architecture

```text
AMBER-ALEMBIC/
├── index.html
├── manifest.json
├── service-worker.js
├── assets/images/icon.svg
├── css/
│   ├── style.css
│   ├── menu.css
│   ├── game.css
│   └── responsive.css
├── js/
│   ├── main.js
│   ├── engine.js
│   ├── background.js
│   ├── game.js
│   ├── ui.js
│   ├── input.js
│   ├── physics.js
│   ├── gravity.js
│   ├── vapor.js
│   ├── alchemy.js
│   ├── temperature.js
│   ├── resin.js
│   ├── scoring.js
│   ├── audio.js
│   ├── levels.js
│   ├── progression.js
│   └── storage.js
└── tests/
    ├── assert.js
    ├── gravity.test.js
    ├── vapor.test.js
    ├── temperature.test.js
    ├── scoring.test.js
    └── test-runner.html
```

---

## Running Locally & Deploying

Serve the root directory over any static HTTP server (required for ES6 modules and the PWA service worker), or enable **GitHub Pages** directly from the repository root (`/` on `main`).

### Automated Tests
Start a local static server and open `tests/test-runner.html` in a modern browser to execute all 15 unit and level-solvability tests.
