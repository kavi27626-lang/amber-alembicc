/**
 * Manages falling amber resin drips, gravity-aligned trajectories,
 * collision detection, channel hardening, and rendering.
 */
export class ResinManager {
  constructor() {
    this.emitters = [];
    this.drips = [];
  }

  /**
   * Initializes emitters for the active level.
   * @param {Array<{ col: number, row: number, interval?: number, initialDelay?: number }>} emitterDefs
   */
  reset(emitterDefs = []) {
    this.drips = [];
    this.emitters = emitterDefs.map((e) => ({
      col: e.col,
      row: e.row,
      interval: e.interval || 6.5,
      timer: e.initialDelay !== undefined ? e.initialDelay : (e.interval || 6.5) * 0.45,
    }));
  }

  /**
   * Advances emitter timers and falling drip positions along the gravity vector.
   * @param {object[][]} grid
   * @param {{ dc: number, dr: number }} gravityVec
   * @param {Array<{ col: number, row: number }>} movableBlocks
   * @param {number} dt
   * @returns {{ hardenedCells: object[], hitActiveVapor: boolean }}
   */
  update(grid, gravityVec, movableBlocks, dt) {
    const rows = grid.length;
    const cols = grid[0]?.length || 0;
    const hardenedCells = [];
    let hitActiveVapor = false;

    for (const em of this.emitters) {
      em.timer -= dt;
      if (em.timer <= 0) {
        em.timer = em.interval;
        this.drips.push({
          x: em.col + 0.5,
          y: em.row + 0.5,
          speed: 2.3,
          radius: 5,
        });
      }
    }

    for (let i = this.drips.length - 1; i >= 0; i--) {
      const drip = this.drips[i];
      drip.x += gravityVec.dc * drip.speed * dt;
      drip.y += gravityVec.dr * drip.speed * dt;

      const col = Math.floor(drip.x);
      const row = Math.floor(drip.y);

      // Out of bounds: harmless splash
      if (col < 0 || col >= cols || row < 0 || row >= rows) {
        this.drips.splice(i, 1);
        continue;
      }

      // Shielded by movable amber block
      if (movableBlocks.some((b) => b.col === col && b.row === row)) {
        this.drips.splice(i, 1);
        continue;
      }

      const cell = grid[row][col];
      if (!cell) {
        this.drips.splice(i, 1);
        continue;
      }

      if (cell.type === 'wall') {
        this.drips.splice(i, 1);
        continue;
      }

      const blockable =
        cell.type === 'pipe' ||
        cell.type === 'rotator' ||
        cell.type === 'valve' ||
        cell.type === 'condenser' ||
        cell.type === 'gate' ||
        cell.type === 'thermal_pipe';

      if (blockable) {
        if (cell.receivingFlow) hitActiveVapor = true;
        cell.resinHardened = true;
        hardenedCells.push(cell);
        this.drips.splice(i, 1);
      }
    }

    return { hardenedCells, hitActiveVapor };
  }

  /**
   * Draws resin emitters and falling amber drips.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ x: number, y: number, tileSize: number }} boardRect
   * @param {number} elapsed
   */
  render(ctx, boardRect, elapsed) {
    const { x, y, tileSize } = boardRect;

    for (const em of this.emitters) {
      const ex = x + (em.col + 0.5) * tileSize;
      const ey = y + (em.row + 0.5) * tileSize;
      const charge = 1 - Math.max(0, Math.min(1, em.timer / em.interval));

      ctx.save();
      ctx.fillStyle = '#9B570F';
      ctx.strokeStyle = '#E9A23B';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ex, ey - tileSize * 0.28, tileSize * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Forming droplet swell
      ctx.fillStyle = '#FFD88A';
      ctx.beginPath();
      ctx.arc(ex, ey - tileSize * 0.12, 2 + charge * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const drip of this.drips) {
      const dx = x + drip.x * tileSize;
      const dy = y + drip.y * tileSize;
      const wobble = 1 + 0.08 * Math.sin(elapsed * 12);

      ctx.save();
      ctx.fillStyle = '#E9A23B';
      ctx.strokeStyle = '#FFD88A';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(dx, dy, drip.radius * wobble, drip.radius * 1.25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
}
