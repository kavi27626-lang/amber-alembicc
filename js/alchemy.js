/**
 * Evaluates vapor fraction compatibility, updates flask fill & purity,
 * and verifies chamber completion criteria.
 */
export class AlchemyProcessor {
  /**
   * Processes vapor deliveries into flasks for one frame.
   * @param {Array<{ flask: object, fraction: string, regulated: boolean, heated: boolean }>} deliveries
   * @param {number} dt
   * @returns {{ contaminated: boolean }}
   */
  processDeliveries(deliveries, dt) {
    let contaminated = false;

    for (const item of deliveries) {
      const { flask, fraction, regulated } = item;
      const target = flask.targetFraction || 'pure';

      if (fraction === 'mixed') {
        // Raw uncondensed vapor contaminates purity and fills slowly
        contaminated = true;
        flask.purity = Math.max(0, flask.purity - 22 * dt);
        flask.fill = Math.min(100, flask.fill + 9 * dt);
      } else if (fraction === target) {
        const fillRate = regulated ? 17 : 24;
        flask.fill = Math.min(100, flask.fill + fillRate * dt);
        if (flask.temperature > 88) {
          flask.purity = Math.max(0, flask.purity - 3.5 * dt);
        }
      } else {
        // Wrong separated fraction entered this flask
        contaminated = true;
        flask.purity = Math.max(0, flask.purity - 24 * dt);
        flask.fill = Math.min(100, flask.fill + 12 * dt);
      }
    }

    return { contaminated };
  }

  /**
   * Checks whether all flasks meet fill & minimum purity goals, plus Eternal Core if required.
   * @param {object[]} flasks
   * @param {object} level
   * @param {object | null} coreCell
   * @returns {{ readyForCore: boolean, completed: boolean, averagePurity: number }}
   */
  evaluateCompletion(flasks, level, coreCell = null) {
    if (!flasks.length) {
      return { readyForCore: false, completed: false, averagePurity: 0 };
    }

    const minPurity = level?.minPurity ?? 70;
    let totalPurity = 0;
    let allFilled = true;
    let allPure = true;

    for (const f of flasks) {
      totalPurity += f.purity;
      if (f.fill < 99.5) allFilled = false;
      if (f.purity < minPurity) allPure = false;
    }

    const averagePurity = totalPurity / flasks.length;
    const readyForCore = allFilled && allPure;
    const completed = level?.requiresCore
      ? readyForCore && Boolean(coreCell?.coreActivated)
      : readyForCore;

    return {
      readyForCore,
      completed,
      averagePurity,
    };
  }
}
