import { createTestSuite, assert, assertEqual } from './assert.js';
import { VaporSimulator } from '../js/vapor.js';
import { AlchemyProcessor } from '../js/alchemy.js';
import { ResinManager } from '../js/resin.js';
import { GameController } from '../js/game.js';

const suite = createTestSuite('Vapor, Resin & Level Solvability');

suite.test('4. Vapor follows valid connected channels through condenser to flask', () => {
  const sim = new VaporSimulator();
  const grid = [[
    { col: 0, row: 0, type: 'boiler', ports: [false, true, false, false], emitFraction: 'mixed' },
    { col: 1, row: 0, type: 'condenser', ports: [false, true, false, true], splitMode: 'purify' },
    { col: 2, row: 0, type: 'flask', ports: [false, false, false, true], flaskId: 'F1', targetFraction: 'pure', fill: 0, purity: 100 },
  ]];

  const res = sim.solveFlow(grid, 'down');
  assertEqual(res.reachedFlasks.length, 1);
  assertEqual(res.reachedFlasks[0].fraction, 'pure');
});

suite.test('5. Incorrect uncondensed route degrades purity and does not yield valid pure elixir', () => {
  const sim = new VaporSimulator();
  const alchemy = new AlchemyProcessor();
  const flask = { col: 1, row: 0, type: 'flask', ports: [false, false, false, true], flaskId: 'F1', targetFraction: 'pure', fill: 0, purity: 100 };
  const grid = [[
    { col: 0, row: 0, type: 'boiler', ports: [false, true, false, false], emitFraction: 'mixed' },
    flask,
  ]];

  const res = sim.solveFlow(grid, 'down');
  assertEqual(res.reachedFlasks[0].fraction, 'mixed');
  alchemy.processDeliveries(res.reachedFlasks, 2.0);
  assert(flask.purity < 70, `Expected contaminated purity < 70, got ${flask.purity}`);

  flask.fill = 100;
  const evalRes = alchemy.evaluateCompletion([flask], { minPurity: 70 });
  assertEqual(evalRes.completed, false, 'Contaminated flask must not complete level');
});

suite.test('9. Hardened resin blocks conduits until cleared', () => {
  const sim = new VaporSimulator();
  const resin = new ResinManager();
  const grid = [
    [{ col: 0, row: 0, type: 'empty', ports: [false, false, false, false] }, { col: 1, row: 0, type: 'empty', ports: [false, false, false, false] }, { col: 2, row: 0, type: 'empty', ports: [false, false, false, false] }],
    [
      { col: 0, row: 1, type: 'boiler', ports: [false, true, false, false], emitFraction: 'mixed' },
      { col: 1, row: 1, type: 'pipe', ports: [false, true, false, true], resinHardened: false },
      { col: 2, row: 1, type: 'flask', ports: [false, false, false, true], flaskId: 'F1', targetFraction: 'pure', fill: 0, purity: 100 },
    ],
  ];

  resin.reset([{ col: 1, row: 0, interval: 5, initialDelay: 0.05 }]);
  resin.update(grid, { dc: 0, dr: 1 }, [], 0.1);
  for (let s = 0; s < 10; s++) {
    resin.update(grid, { dc: 0, dr: 1 }, [], 0.1);
  }
  assertEqual(grid[1][1].resinHardened, true, 'Drip must harden on pipe');

  const flow = sim.solveFlow(grid, 'down');
  assertEqual(flow.reachedFlasks.length, 0, 'Resin-clogged pipe must block vapor');
});

suite.test('10. Purity and completion evaluate accurately across all 6 levels', () => {
  // Simulate solving each of the 6 levels via real GameController interactions
  function runSim(game, steps = 80, dt = 0.25) {
    for (let i = 0; i < steps && game.status === 'playing'; i++) {
      game.update(dt);
    }
  }

  // Level 1
  const g1 = new GameController({ ui: null, progression: null });
  g1.loadLevel(1);
  g1.handleCellPointer(1, 2, { activateImmediately: true });
  g1.handleCellPointer(2, 2, { activateImmediately: true });
  g1.handleCellPointer(4, 2, { activateImmediately: true });
  g1.toggleFlow();
  runSim(g1);
  assertEqual(g1.status, 'won', 'Level 1 must be solvable');

  // Level 2 (Lower maze route)
  const g2 = new GameController({ ui: null, progression: null });
  g2.loadLevel(2);
  g2.handleCellPointer(1, 2, { activateImmediately: true }); // valve South
  g2.handleCellPointer(1, 3, { activateImmediately: true }); // rot -> 3
  g2.handleCellPointer(1, 3, { activateImmediately: true }); // rot -> 0 (NE)
  g2.handleCellPointer(2, 3, { activateImmediately: true }); // H
  g2.handleCellPointer(3, 3, { activateImmediately: true }); // H -> action 5 rotates gravity Left!
  g2.handleCellPointer(4, 3, { activateImmediately: true }); // rot -> 2
  g2.handleCellPointer(4, 3, { activateImmediately: true }); // rot -> 3 (NW)
  g2.handleCellPointer(4, 2, { activateImmediately: true }); // rot -> 2
  g2.handleCellPointer(4, 2, { activateImmediately: true }); // rot -> 3
  g2.handleCellPointer(4, 2, { activateImmediately: true }); // rot -> 0 (ESW)
  g2.toggleFlow();
  runSim(g2);
  assertEqual(g2.status, 'won', 'Level 2 must be solvable');

  // Level 3
  const g3 = new GameController({ ui: null, progression: null });
  g3.loadLevel(3);
  g3.handleCellPointer(4, 1, { activateImmediately: true }); // H
  g3.handleCellPointer(6, 0, { activateImmediately: true }); // Cooler F1
  g3.handleCellPointer(2, 5, { activateImmediately: true }); // NE
  g3.handleCellPointer(4, 5, { activateImmediately: true }); // Valve East
  g3.toggleFlow();
  runSim(g3);
  assertEqual(g3.status, 'won', 'Level 3 must be solvable');

  // Level 4
  const g4 = new GameController({ ui: null, progression: null });
  g4.loadLevel(4);
  g4.handleCellPointer(4, 1, { activateImmediately: true }); // V
  g4.handleCellPointer(4, 3, { activateImmediately: true }); // NE
  g4.handleCellPointer(6, 3, { activateImmediately: true }); // H
  g4.handleCellPointer(7, 3, { activateImmediately: true }); // SW
  g4.handleCellPointer(6, 5, { activateImmediately: true }); // Action 5 -> gravity Left -> opens Gate A!
  g4.toggleFlow();
  runSim(g4);
  assertEqual(g4.status, 'won', 'Level 4 must be solvable');

  // Level 5
  const g5 = new GameController({ ui: null, progression: null });
  g5.loadLevel(5);
  g5.handleCellPointer(1, 3, { activateImmediately: true }); // REG
  g5.handleCellPointer(2, 1, { activateImmediately: true }); // SE
  g5.handleCellPointer(7, 0, { activateImmediately: true }); // Cooler F1
  g5.handleCellPointer(5, 6, { activateImmediately: true }); // Valve East
  g5.toggleFlow();
  runSim(g5, 100);
  assertEqual(g5.status, 'won', 'Level 5 must be solvable');

  // Level 6
  const g6 = new GameController({ ui: null, progression: null });
  g6.loadLevel(6);
  g6.handleCellPointer(4, 1, { activateImmediately: true }); // Action 1: REG
  g6.handleCellPointer(5, 3, { activateImmediately: true }); // Action 2: H
  g6.handleCellPointer(8, 2, { activateImmediately: true }); // Action 3: Cooler F1
  g6.handleCellPointer(2, 2, { activateImmediately: true }); // Action 4: Purge (2,3)
  g6.handleCellPointer(1, 3, { activateImmediately: true }); // Action 5 -> H & gravity Left -> Gate A opens!
  g6.handleCellPointer(0, 2, { activateImmediately: true }); // Action 6: Cooler F2
  g6.toggleFlow();
  runSim(g6, 40);
  g6.handleCellPointer(4, 5, { activateImmediately: true }); // Action 7: Ignite Eternal Alembic Core!
  g6.update(0.1);
  assertEqual(g6.status, 'won', 'Level 6 must be solvable');
});

export default suite;
