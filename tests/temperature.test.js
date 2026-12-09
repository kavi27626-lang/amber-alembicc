import { createTestSuite, assert, assertEqual } from './assert.js';
import { TemperatureController, TEMP_CONSTANTS } from '../js/temperature.js';
import { GameController } from '../js/game.js';

const suite = createTestSuite('Temperature & Cooling System');

suite.test('6. Flask temperature increases under heated or wrong-fraction flow', () => {
  const tempCtrl = new TemperatureController();
  const flask = { type: 'flask', flaskId: 'F1', targetFraction: 'pure', temperature: 26 };
  const grid = [[flask]];

  tempCtrl.update(grid, [{ flask, fraction: 'mixed', regulated: false, heated: true }], 1.0);
  assert(flask.temperature > 26, 'Flask temperature must rise on wrong/uncondensed vapor');
});

suite.test('7. Cooling valves reduce flask temperature', () => {
  const tempCtrl = new TemperatureController();
  const flask = { type: 'flask', flaskId: 'F1', targetFraction: 'pure', temperature: 92 };
  const cooler = { type: 'cooler', active: true };
  const grid = [[cooler], [flask]];

  tempCtrl.update(grid, [], 1.0);
  assert(flask.temperature < 92, 'Active adjacent cooler must decrease temperature');
});

suite.test('8. Overheating triggers the Game Over failure state', () => {
  const game = new GameController({ ui: null, progression: null });
  game.loadLevel(1);
  const flask = game.getFlasks()[0];
  flask.temperature = TEMP_CONSTANTS.OVERHEAT + 1;

  game.update(0.1);
  assertEqual(game.status, 'lost', 'Exceeding overheat threshold must trigger lost state');
  assertEqual(game.overheatedEver, true);
});

export default suite;
