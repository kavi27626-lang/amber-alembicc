import { DIR_OFFSET } from './physics.js';

export const TEMP_CONSTANTS = {
  AMBIENT: 26,
  WARNING: 70,
  CRITICAL: 95,
  OVERHEAT: 120,
};

/**
 * Manages per-flask thermal dynamics, heating zones, cooling valves,
 * and overheating failure detection.
 */
export class TemperatureController {
  /**
   * Returns temperature band classification for UI and warnings.
   * @param {number} temp
   * @returns {'safe' | 'warning' | 'critical' | 'overheat'}
   */
  static classify(temp) {
    if (temp >= TEMP_CONSTANTS.OVERHEAT) return 'overheat';
    if (temp >= TEMP_CONSTANTS.CRITICAL) return 'critical';
    if (temp >= TEMP_CONSTANTS.WARNING) return 'warning';
    return 'safe';
  }

  /**
   * Updates all flask temperatures dynamically for one simulation step.
   * @param {object[][]} grid
   * @param {Array<{ flask: object, fraction: string, regulated: boolean, heated: boolean }>} deliveries
   * @param {number} dt
   * @param {number} [heatMultiplier=1]
   * @returns {{ anyWarning: boolean, anyCritical: boolean, overheatedFlask: object | null }}
   */
  update(grid, deliveries, dt, heatMultiplier = 1) {
    const rows = grid.length;
    const cols = grid[0]?.length || 0;

    const deliveryByFlask = new Map();
    for (const d of deliveries) {
      deliveryByFlask.set(d.flask, d);
    }

    let anyWarning = false;
    let anyCritical = false;
    let overheatedFlask = null;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (cell.type !== 'flask') continue;

        let activeCoolers = 0;
        let adjacentHeaters = 0;

        for (const off of DIR_OFFSET) {
          const nr = r + off.dr;
          const nc = c + off.dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          const adj = grid[nr][nc];
          if (adj.type === 'cooler' && adj.active) activeCoolers++;
          if (adj.type === 'heater') adjacentHeaters++;
        }

        const delivery = deliveryByFlask.get(cell);
        let rate = -2.8; // Natural ambient dissipation when idle

        if (delivery) {
          const target = cell.targetFraction || 'pure';
          const wrongFraction = delivery.fraction === 'mixed' || delivery.fraction !== target;
          if (wrongFraction) {
            rate = 18 * heatMultiplier;
          } else if (delivery.heated) {
            rate = (delivery.regulated ? 9 : 16) * heatMultiplier;
          } else if (delivery.regulated) {
            rate = 2.2 * heatMultiplier;
          } else {
            rate = 5.5 * heatMultiplier;
          }
        }

        rate += adjacentHeaters * 6.5 * heatMultiplier;
        rate -= activeCoolers * 13.5;

        cell.temperature = Math.max(
          TEMP_CONSTANTS.AMBIENT,
          Math.min(TEMP_CONSTANTS.OVERHEAT + 5, (cell.temperature || TEMP_CONSTANTS.AMBIENT) + rate * dt)
        );

        const band = TemperatureController.classify(cell.temperature);
        if (band === 'warning') anyWarning = true;
        if (band === 'critical') anyCritical = true;
        if (band === 'overheat' && !overheatedFlask) {
          overheatedFlask = cell;
        }
      }
    }

    return { anyWarning, anyCritical, overheatedFlask };
  }
}
