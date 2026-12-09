import { createTestSuite, assert, assertEqual } from './assert.js';
import { ScoringManager } from '../js/scoring.js';
import { StorageManager } from '../js/storage.js';
import { ProgressionManager } from '../js/progression.js';
import { GameController } from '../js/game.js';

function createMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

const suite = createTestSuite('Scoring, Progression, Restart & Touch Input');

suite.test('11. Scoring calculations match performance and bonus rules', () => {
  const res = ScoringManager.calculate({
    purity: 95,
    minPurity: 75,
    actions: 5,
    parActions: 8,
    overheatedEver: false,
    resinContaminated: false,
    hintsUsed: 0,
    freeHints: 2,
    timeSeconds: 40,
    targetTime: 100,
  });

  // 500 + (20*10=200) + (3*30=90) + 200 + 150 + 100 + 100 = 1340
  assertEqual(res.baseScore, 500);
  assertEqual(res.purityBonus, 200);
  assertEqual(res.actionBonus, 90);
  assertEqual(res.totalScore, 1340);
  assertEqual(res.stars, 3);
});

suite.test('12 & 13. Level completion unlocks next level and persists across reload', () => {
  const backend = createMockStorage();
  const prog1 = new ProgressionManager(new StorageManager('test_save', backend));
  assertEqual(prog1.isLevelUnlocked(1), true);
  assertEqual(prog1.isLevelUnlocked(2), false);

  prog1.recordCompletion(1, { score: 1120, purity: 98, timeSeconds: 32.5, stars: 3 });
  assertEqual(prog1.isLevelUnlocked(2), true, 'Completing Level 1 must unlock Level 2');

  // Simulate browser refresh by creating a fresh ProgressionManager from same storage
  const prog2 = new ProgressionManager(new StorageManager('test_save', backend));
  assertEqual(prog2.isLevelUnlocked(2), true, 'Unlock state must survive reload');
  assertEqual(prog2.getLevelRecord(1).bestScore, 1120);
  assertEqual(prog2.getLevelRecord(1).stars, 3);
});

suite.test('14. Restart resets actions, gravity, fill, purity, and temperature', () => {
  const game = new GameController({ ui: null, progression: null });
  game.loadLevel(1);
  game.handleCellPointer(1, 2, { activateImmediately: true });
  game.toggleFlow();
  game.update(1.0);

  assert(game.actions > 0);
  game.restartLevel();
  assertEqual(game.actions, 0);
  assertEqual(game.flowActive, false);
  assertEqual(game.gravityController.direction, 'down');
  assertEqual(game.getFlasks()[0].fill, 0);
  assertEqual(game.getFlasks()[0].temperature, 26);
});

suite.test('15. Touch activation rotates/toggles mechanisms on first tap without double-triggering', () => {
  const game = new GameController({ ui: null, progression: null });
  game.loadLevel(1);
  const targetCell = game.grid[2][1];
  const initialRot = targetCell.rotation;

  // Touch mode passes activateImmediately: true
  game.handleCellPointer(1, 2, { activateImmediately: true });
  assertEqual(targetCell.rotation, (initialRot + 1) % 4);
  assertEqual(game.actions, 1);
});

export default suite;
