const PORTS = {
  N: [true, false, false, false],
  E: [false, true, false, false],
  S: [false, false, true, false],
  W: [false, false, false, true],
  H: [false, true, false, true],      // East - West
  V: [true, false, true, false],      // North - South
  NE: [true, true, false, false],     // North - East (rot 1 -> SE, rot 2 -> SW, rot 3 -> NW)
  ESW: [false, true, true, true],     // East - South - West
  NES: [true, true, true, false],     // North - East - South
  ALL: [true, true, true, true],
};

function tile(col, row, type, extra = {}) {
  return { col, row, type, ...extra };
}

/**
 * Complete configuration for all 6 playable chambers.
 */
export const LEVELS = [
  // ==========================================================================
  // LEVEL 1 — THE FIRST DISTILLATION (Easy, >=70% purity)
  // ==========================================================================
  {
    id: 1,
    name: 'THE FIRST DISTILLATION',
    difficulty: 'Easy',
    theme: 'Beginner Amber Cavern',
    story: 'The apprentice discovers an abandoned amber laboratory and learns the basics of vapor condensation.',
    objective: 'Route vapor through the Condensation Chamber (C) into the Flask (>=70% purity).',
    minPurity: 70,
    parActions: 4,
    targetTime: 85,
    maxActions: null,
    freeHints: 2,
    heatMultiplier: 0.65,
    tutorial: [
      'Click or tap the misaligned pipe at (2,3), switch the Valve at (3,3) East, and align (5,3) to reach the Flask.',
      'Press Space or tap Ignite Flow once the conduit is aligned.',
    ],
    hints: [
      'Click (2, 3) twice to rotate the vertical pipe horizontal.',
      'Switch the Directional Valve at (3, 3) so its amber pointer aims East toward the Condenser (C), avoiding the raw South bypass.',
      'Rotate (5, 3) horizontal, then press Space / Ignite Flow. Activate the Cooler (❄) above the Flask if it gets warm.',
    ],
    cols: 6,
    rows: 5,
    tiles: [
      // Cavern walls
      tile(0, 0, 'wall'), tile(1, 0, 'wall'), tile(2, 0, 'wall'), tile(3, 0, 'wall'), tile(4, 0, 'wall'), tile(5, 0, 'wall'),
      tile(0, 4, 'wall'), tile(1, 4, 'wall'), tile(5, 4, 'wall'),
      // Boiler -> Rotator -> Valve -> Condenser -> Rotator -> Flask
      tile(0, 2, 'boiler', { ports: PORTS.E, emitFraction: 'mixed' }),
      tile(1, 2, 'rotator', { ports: PORTS.V, rotation: 0, locked: false }), // Needs 1 rot -> H
      tile(2, 2, 'valve', { ports: PORTS.ESW, valveDirs: [2, 1], valveIndex: 0 }), // Starts South (wrong raw route), switch to East (1)
      tile(3, 2, 'condenser', { ports: PORTS.H, splitMode: 'purify' }),
      tile(4, 2, 'rotator', { ports: PORTS.V, rotation: 0, locked: false }), // Needs 1 rot -> H
      tile(5, 2, 'flask', { ports: [false, false, true, true], flaskId: 'F1', targetFraction: 'pure' }),
      // Optional Cooling Valve above Flask
      tile(5, 1, 'cooler', { active: false }),
      // Wrong uncondensed lower bypass (teaches condensation necessity)
      tile(2, 3, 'pipe', { ports: [true, true, false, false] }), // N-E
      tile(3, 3, 'pipe', { ports: PORTS.H }),
      tile(4, 3, 'pipe', { ports: PORTS.H }),
      tile(5, 3, 'pipe', { ports: [true, false, false, true] }), // N-W into Flask South port
    ],
    resinEmitters: [],
    movableBlocks: [],
  },

  // ==========================================================================
  // LEVEL 2 — THE RESIN MAZE (Easy-Medium, >=75% purity)
  // ==========================================================================
  {
    id: 2,
    name: 'THE RESIN MAZE',
    difficulty: 'Easy–Medium',
    theme: 'Fossilized Amber Passage',
    story: 'Dripping resin hardens along the upper conduits while gravity begins to shift every five actions.',
    objective: 'Bypass or purge resin blocks and condense >=75% pure elixir.',
    minPurity: 75,
    parActions: 8,
    targetTime: 115,
    maxActions: null,
    freeHints: 2,
    heatMultiplier: 0.85,
    tutorial: [
      'Resin blocks (2,3)! Either purge it with the CLR valve at (3,2) or switch the Valve at (2,3) South into the lower maze.',
      'Remember: every 5th valid mechanism action rotates gravity 90° clockwise.',
    ],
    hints: [
      'Flip the Valve at (2, 3) to point South (down) toward the open lower maze—or activate the Purge Valve (CLR) at (3, 2).',
      'Align the lower maze elbows at (2, 4), (3, 4), (4, 4), and (5, 4) so vapor flows into (5, 3).',
      'Rotate (5, 3) so its T-junction feeds East through the Condenser (C) at (6, 3) into the Flask.',
    ],
    cols: 7,
    rows: 6,
    tiles: [
      tile(0, 0, 'wall'), tile(1, 0, 'wall'), tile(6, 0, 'wall'),
      tile(0, 5, 'wall'), tile(6, 5, 'wall'),
      // Boiler
      tile(0, 2, 'boiler', { ports: PORTS.E, emitFraction: 'mixed' }),
      // Branching Valve
      tile(1, 2, 'valve', { ports: PORTS.ESW, valveDirs: [1, 2], valveIndex: 0 }), // Starts pointing East into resin
      // Upper resin-clogged route + Purge Valve above it
      tile(2, 1, 'purger', { active: false }),
      tile(2, 2, 'pipe', { ports: PORTS.H, resinHardened: true }),
      tile(3, 2, 'rotator', { ports: PORTS.V, rotation: 0, locked: false }), // Needs 1 rot -> H
      // Junction before Condenser
      tile(4, 2, 'rotator', { ports: PORTS.ESW, rotation: 1, locked: false }), // Rotate to rot 0 (E-S-W) or rot 2
      tile(5, 2, 'condenser', { ports: PORTS.H, splitMode: 'purify' }),
      tile(6, 2, 'flask', { ports: PORTS.W, flaskId: 'F1', targetFraction: 'pure' }),
      tile(6, 1, 'cooler', { active: false }),
      // Lower maze route
      tile(1, 3, 'rotator', { ports: PORTS.NE, rotation: 2, locked: false }), // Needs 2 rot -> NE
      tile(2, 3, 'rotator', { ports: PORTS.V, rotation: 0, locked: false }),  // Needs 1 rot -> H
      tile(3, 3, 'rotator', { ports: PORTS.V, rotation: 0, locked: false }),  // Needs 1 rot -> H
      tile(4, 3, 'rotator', { ports: PORTS.NE, rotation: 1, locked: false }), // Needs 2 rot -> NW (rot 3)
      // Wrong contaminated branch at bottom
      tile(1, 4, 'pipe', { ports: PORTS.H }),
      tile(2, 4, 'pipe', { ports: PORTS.H }),
    ],
    resinEmitters: [
      { col: 4, row: 0, interval: 8.5, initialDelay: 4.5 },
    ],
    movableBlocks: [],
  },

  // ==========================================================================
  // LEVEL 3 — THE TWIN FLASK EXPERIMENT (Medium, >=80% purity, 2 flasks)
  // ==========================================================================
  {
    id: 3,
    name: 'THE TWIN FLASK EXPERIMENT',
    difficulty: 'Medium',
    theme: 'Dual Alchemy Chamber',
    story: 'Two volatile fractions must be split and cooled independently inside a twin-vessel chamber.',
    objective: 'Fill both Cyan & Amber flasks with >=80% purity within 24 actions.',
    minPurity: 80,
    parActions: 6,
    targetTime: 140,
    maxActions: 24,
    freeHints: 2,
    heatMultiplier: 0.9,
    tutorial: [
      'Condenser (C) separates Light Cyan vapor UP (against Down gravity) and Heavy Amber vapor DOWN.',
      'Align both branches and activate the top Cooling Valve (❄) before starting flow.',
    ],
    hints: [
      'Keep gravity pointing Down (fewer than 5 actions) or cycle back to Down so (C) splits Cyan upward and Amber downward.',
      'Rotate (5, 2) horizontal for the Cyan flask, and rotate (3, 6) + switch Valve (5, 6) East for the Amber flask.',
      'Activate the top Cooling Valve (❄) at (7, 1) to offset the thermal pipe feeding Flask F1.',
    ],
    cols: 7,
    rows: 7,
    tiles: [
      tile(0, 0, 'wall'), tile(1, 0, 'wall'), tile(2, 0, 'wall'), tile(3, 0, 'wall'), tile(4, 0, 'wall'),
      tile(0, 6, 'wall'), tile(1, 6, 'wall'),
      // Boiler -> Regulator -> Gravity-splitting Condenser
      tile(0, 3, 'boiler', { ports: PORTS.E, emitFraction: 'mixed' }),
      tile(1, 3, 'regulator', { ports: PORTS.H, active: false }),
      tile(2, 3, 'condenser', { ports: [true, false, true, true], splitMode: 'gravity' }),
      // Upper Cyan branch (row 2 -> row 1)
      tile(2, 2, 'pipe', { ports: PORTS.V }),
      tile(2, 1, 'pipe', { ports: [false, true, true, false] }), // S-E elbow
      tile(3, 1, 'pipe', { ports: PORTS.H }),
      tile(4, 1, 'rotator', { ports: PORTS.V, rotation: 0, locked: false }), // Needs 1 rot -> H
      tile(5, 1, 'thermal_pipe', { ports: PORTS.H }),
      tile(6, 1, 'flask', { ports: PORTS.W, flaskId: 'F1', targetFraction: 'cyan' }),
      tile(6, 0, 'cooler', { active: false }),
      // Lower Amber branch (row 4 -> row 5)
      tile(2, 4, 'pipe', { ports: PORTS.V }),
      tile(2, 5, 'rotator', { ports: PORTS.NE, rotation: 3, locked: false }), // Needs 1 rot -> NE (rot 0)
      tile(3, 5, 'pipe', { ports: PORTS.H }),
      tile(4, 5, 'valve', { ports: PORTS.ESW, valveDirs: [2, 1], valveIndex: 0 }), // Needs 1 click -> East (1)
      tile(5, 5, 'pipe', { ports: PORTS.H }),
      tile(6, 5, 'flask', { ports: PORTS.W, flaskId: 'F2', targetFraction: 'amber' }),
      tile(6, 6, 'cooler', { active: false }),
      // Wrong South drain off valve
      tile(4, 6, 'wall'),
    ],
    resinEmitters: [],
    movableBlocks: [],
  },

  // ==========================================================================
  // LEVEL 4 — THE ROTATING ABYSS (Medium-Hard, >=85% purity, movable blocks)
  // ==========================================================================
  {
    id: 4,
    name: 'THE ROTATING ABYSS',
    difficulty: 'Medium–Hard',
    theme: 'Rotating Amber Cavern',
    story: 'Heavy amber counterweights slide across ancient shafts as gravity revolves around the abyss.',
    objective: 'Shift gravity Left (5th action) to press Switch A, open Gate A, and condense >=85% purity.',
    minPurity: 85,
    parActions: 6,
    targetTime: 160,
    maxActions: 26,
    freeHints: 1,
    heatMultiplier: 0.95,
    tutorial: [
      'Align the conduits on the right and let your 5th action rotate gravity Left so the amber block presses SW:A!',
    ],
    hints: [
      'Rotate (5, 2) vertical, (5, 4) to North-East, (7, 4) horizontal, and (8, 4) to South-West.',
      'Your 5th action (for example toggling the Cooler ❄ beside the Flask) shifts gravity Left, sliding the counterweight onto SW:A to open Gate G:A.',
      'If resin clogs (7, 4), click the Purge Valve (CLR) at (7, 5) to dissolve it.',
    ],
    cols: 8,
    rows: 7,
    tiles: [
      // Left counterweight chamber framing
      tile(0, 0, 'wall'), tile(1, 0, 'wall'), tile(2, 0, 'wall'), tile(3, 0, 'wall'),
      tile(0, 1, 'wall'), tile(1, 1, 'wall'), tile(2, 1, 'wall'),
      tile(0, 2, 'wall'), tile(1, 2, 'switch', { channelId: 'A' }),
      tile(0, 3, 'wall'), tile(1, 3, 'wall'), tile(2, 3, 'wall'), tile(3, 3, 'wall'),
      tile(0, 4, 'wall'), tile(0, 5, 'wall'), tile(0, 6, 'wall'),
      // Right alchemical pipeline
      tile(4, 0, 'boiler', { ports: PORTS.S, emitFraction: 'mixed' }),
      tile(4, 1, 'rotator', { ports: PORTS.H, rotation: 0, locked: false }), // Action 1 -> V
      tile(4, 2, 'condenser', { ports: PORTS.V, splitMode: 'purify' }),
      tile(4, 3, 'rotator', { ports: PORTS.NE, rotation: 3, locked: false }), // Action 2 -> NE
      tile(5, 3, 'gate', { ports: PORTS.H, channelId: 'A', isOpen: false }),
      tile(6, 3, 'rotator', { ports: PORTS.V, rotation: 0, locked: false }), // Action 3 -> H
      tile(7, 3, 'rotator', { ports: PORTS.NE, rotation: 1, locked: false }), // Action 4 -> SW (rot 2)
      tile(7, 4, 'pipe', { ports: PORTS.V }),
      tile(7, 5, 'flask', { ports: PORTS.N, flaskId: 'F1', targetFraction: 'pure' }),
      tile(6, 5, 'cooler', { active: false }), // Action 5 -> rotates gravity Left!
      tile(6, 4, 'purger', { active: false }),
    ],
    resinEmitters: [
      { col: 6, row: 0, interval: 9.0, initialDelay: 5.5 },
    ],
    movableBlocks: [
      { id: 'B1', col: 3, row: 1 },
    ],
  },
  // ==========================================================================
  // LEVEL 5 — THE OVERHEATED SANCTUM (Hard, >=90% purity, furnaces & cooling)
  // ==========================================================================
  {
    id: 5,
    name: 'THE OVERHEATED SANCTUM',
    difficulty: 'Hard',
    theme: 'Ancient Amber Furnace',
    story: 'Geothermal amber furnaces scorch the conduits while rapid resin drips threaten every seal.',
    objective: 'Manage heating zones with Flow Regulator & Cooling Valves for >=90% purity.',
    minPurity: 90,
    parActions: 6,
    targetTime: 180,
    maxActions: 28,
    freeHints: 1,
    heatMultiplier: 1.1,
    tutorial: [
      'Engage the Flow Regulator (REG) and Cooling Valves (❄) before vapor surges past the geothermal furnaces.',
    ],
    hints: [
      'Click REG at (2, 4) to throttle heat, rotate (3, 2) to South-East, and switch Valve (6, 7) East.',
      'Activate the Cooling Valve (❄) above Flask F1 at (8, 1) to neutralize the furnace heat.',
      'If resin drips from the ceiling onto (5, 2), activate the Purge Valve (CLR) at (5, 3).',
    ],
    cols: 8,
    rows: 8,
    tiles: [
      tile(0, 0, 'wall'), tile(1, 0, 'wall'), tile(2, 0, 'wall'), tile(3, 0, 'wall'),
      tile(0, 7, 'wall'), tile(1, 7, 'wall'),
      // Boiler -> Regulator -> Gravity Condenser
      tile(0, 3, 'boiler', { ports: PORTS.E, emitFraction: 'mixed' }),
      tile(1, 3, 'regulator', { ports: PORTS.H, active: false }), // Action 1
      tile(2, 3, 'condenser', { ports: [true, false, true, true], splitMode: 'gravity' }),
      // Upper Cyan heated line
      tile(2, 2, 'pipe', { ports: PORTS.V }),
      tile(2, 1, 'rotator', { ports: PORTS.NE, rotation: 0, locked: false }), // Action 2 -> SE (rot 1)
      tile(3, 1, 'thermal_pipe', { ports: PORTS.H }),
      tile(4, 1, 'pipe', { ports: PORTS.H }),
      tile(5, 1, 'thermal_pipe', { ports: PORTS.H }),
      tile(6, 1, 'pipe', { ports: PORTS.H }),
      tile(7, 1, 'flask', { ports: PORTS.W, flaskId: 'F1', targetFraction: 'cyan' }),
      tile(7, 0, 'cooler', { active: false }), // Action 3
      tile(7, 2, 'heater'),
      tile(4, 2, 'purger', { active: false }),
      // Lower Amber heated line
      tile(2, 4, 'pipe', { ports: PORTS.V }),
      tile(2, 5, 'pipe', { ports: PORTS.V }),
      tile(2, 6, 'pipe', { ports: PORTS.NE }),
      tile(3, 6, 'pipe', { ports: PORTS.H }),
      tile(4, 6, 'thermal_pipe', { ports: PORTS.H }),
      tile(5, 6, 'valve', { ports: PORTS.ESW, valveDirs: [2, 1], valveIndex: 0 }), // Action 4 -> East
      tile(6, 6, 'pipe', { ports: PORTS.H }),
      tile(7, 6, 'flask', { ports: PORTS.W, flaskId: 'F2', targetFraction: 'amber' }),
      tile(7, 5, 'cooler', { active: false }),
      tile(7, 7, 'heater'),
      tile(5, 7, 'wall'),
    ],
    resinEmitters: [
      { col: 4, row: 0, interval: 6.5, initialDelay: 6.0 },
    ],
    movableBlocks: [],
  },

  // ==========================================================================
  // LEVEL 6 — THE ETERNAL ALEMBIC (Expert, >=95% purity, Eternal Core)
  // ==========================================================================
  {
    id: 6,
    name: 'THE ETERNAL ALEMBIC',
    difficulty: 'Expert',
    theme: 'Ancient Amber Master Laboratory',
    story: 'All cavern forces converge around the Eternal Alembic Core—one final synthesis remains.',
    objective: 'Shift gravity Left (5th action), fill both flasks (>=95%), then ignite the Eternal Core.',
    minPurity: 95,
    parActions: 8,
    targetTime: 210,
    maxActions: 34,
    freeHints: 1,
    requiresCore: true,
    heatMultiplier: 1.15,
    tutorial: [
      'Engage REG, align East & West wings, purge the clogged conduit, and use your 5th action to shift gravity Left!',
      'Once both flasks reach 100% (>=95% purity), select and activate the Eternal Alembic Core.',
    ],
    hints: [
      'Engage REG at (5, 2), rotate (6, 4) & (2, 4) horizontal, purge (3, 4) via CLR at (3, 3), and toggle Cooler (❄) at (9, 3).',
      'On your 5th action, gravity rotates Left: Counterweight B1 presses SW:A to open Gate G:A, and (C) splits Cyan East / Amber West!',
      'Engage the West Cooler at (1, 3) if needed, then click CORE at (5, 6) once both flasks reach 100%.',
    ],
    cols: 9,
    rows: 8,
    tiles: [
      // Central boiler -> regulator -> omni-condenser
      tile(4, 0, 'boiler', { ports: PORTS.S, emitFraction: 'mixed' }),
      tile(4, 1, 'regulator', { ports: PORTS.V, active: false }), // Action 1
      tile(4, 2, 'pipe', { ports: PORTS.V }),
      tile(4, 3, 'condenser', { ports: [true, true, false, true], splitMode: 'gravity' }),
      // East Cyan Wing (anti-gravity when gravity is Left)
      tile(5, 3, 'rotator', { ports: PORTS.V, rotation: 0, locked: false }), // Action 2 -> H
      tile(6, 3, 'thermal_pipe', { ports: PORTS.H }),
      tile(7, 3, 'pipe', { ports: PORTS.H }),
      tile(8, 3, 'flask', { ports: PORTS.W, flaskId: 'F1', targetFraction: 'cyan' }),
      tile(8, 2, 'cooler', { active: false }), // Action 3
      tile(8, 4, 'heater'),
      // West Amber Wing (gravity-aligned when gravity is Left)
      tile(3, 3, 'gate', { ports: PORTS.H, channelId: 'A', isOpen: false }),
      tile(2, 2, 'purger', { active: false }), // Action 4 -> clears (2, 3)
      tile(2, 3, 'pipe', { ports: PORTS.H, resinHardened: true }),
      tile(1, 3, 'rotator', { ports: PORTS.V, rotation: 0, locked: false }), // Action 5 -> H & shifts gravity Left!
      tile(0, 3, 'flask', { ports: PORTS.E, flaskId: 'F2', targetFraction: 'amber' }),
      tile(0, 2, 'cooler', { active: false }),
      tile(0, 4, 'heater'),
      // Counterweight shaft (B1 slides Left onto SW:A when gravity shifts Left)
      tile(0, 5, 'wall'), tile(1, 5, 'wall'), tile(2, 5, 'wall'),
      tile(0, 6, 'wall'), tile(1, 6, 'switch', { channelId: 'A' }),
      tile(0, 7, 'wall'), tile(1, 7, 'wall'), tile(2, 7, 'wall'), tile(3, 7, 'wall'),
      // Eternal Alembic Core
      tile(4, 5, 'core', { coreActivated: false }),
      // Cavern walls
      tile(7, 0, 'wall'), tile(8, 0, 'wall'), tile(0, 0, 'wall'), tile(1, 0, 'wall'),
    ],
    resinEmitters: [
      { col: 6, row: 0, interval: 7.0, initialDelay: 5.5 },
    ],
    movableBlocks: [
      { id: 'B1', col: 3, row: 5 },
    ],
  },
];

export function getLevelById(id) {
  return LEVELS.find((lvl) => lvl.id === Number(id)) || LEVELS[0];
}
