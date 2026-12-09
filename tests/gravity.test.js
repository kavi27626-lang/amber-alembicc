import { createTestSuite, assert, assertEqual } from './assert.js';
import { GravityController, GRAVITY_SEQUENCE } from '../js/gravity.js';
import { GameController } from '../js/game.js';

const suite = createTestSuite('Gravity System');

suite.test('1. Gravity rotates correctly after every five valid actions', () => {
  const g = new GravityController();
  assertEqual(g.direction, 'down');

  for (let i = 1; i <= 4; i++) {
    const res = g.registerAction();
    assertEqual(res.rotated, false, `Action ${i} should not rotate`);
    assertEqual(g.direction, 'down');
  }

  const fifth = g.registerAction();
  assertEqual(fifth.rotated, true, 'Action 5 must rotate gravity');
  assertEqual(g.direction, 'left');
  assertEqual(g.rotationCount, 1);
});

suite.test('2. Gravity follows exact clockwise sequence Down -> Left -> Up -> Right -> Down', () => {
  const g = new GravityController();
  const observed = [g.direction];
  for (let step = 0; step < 4; step++) {
    for (let a = 0; a < 5; a++) {
      g.registerAction();
    }
    observed.push(g.direction);
  }
  assertEqual(JSON.stringify(observed), JSON.stringify(['down', 'left', 'up', 'right', 'down']));
  assertEqual(GRAVITY_SEQUENCE.length, 4);
});

suite.test('3. Menu, pause, and UI cursor actions do not count as gameplay actions', () => {
  const game = new GameController({ ui: null, progression: null });
  game.loadLevel(1);

  game.moveSelection(1, 0);
  game.moveSelection(0, 1);
  game.pause();
  game.resume();
  game.toggleFlow();
  game.requestHint();

  assertEqual(game.actions, 0, 'Non-mechanism UI actions must not increment action counter');
  assertEqual(game.gravityController.validActions, 0);
  assertEqual(game.gravityController.direction, 'down');
});

suite.test('Movable amber blocks slide with gravity and activate pressure switches & gates', () => {
  const g = new GravityController();
  const grid = [
    [{ type: 'wall' }, { type: 'wall' }, { type: 'wall' }],
    [{ type: 'switch', channelId: 'A', pressed: false }, { type: 'empty' }, { type: 'empty' }],
    [{ type: 'gate', channelId: 'A', isOpen: false }, { type: 'wall' }, { type: 'wall' }],
  ];
  const blocks = [{ id: 'B1', col: 2, row: 1 }];

  g.stepMovableObjects(blocks, grid);
  assertEqual(blocks[0].col, 2, 'Down gravity keeps block at col 2');
  assertEqual(grid[2][0].isOpen, false, 'Gate A remains closed');

  for (let i = 0; i < 5; i++) g.registerAction();
  assertEqual(g.direction, 'left');
  g.stepMovableObjects(blocks, grid);

  assertEqual(blocks[0].col, 0, 'Left gravity slides block onto Switch A');
  assertEqual(grid[1][0].pressed, true, 'Switch A must be pressed');
  assertEqual(grid[2][0].isOpen, true, 'Gate A must open when Switch A is pressed');
});

export default suite;
