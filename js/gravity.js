export const GRAVITY_SEQUENCE = ['down', 'left', 'up', 'right'];

export const GRAVITY_VECTORS = {
  down: { dc: 0, dr: 1, angle: 0 },
  left: { dc: -1, dr: 0, angle: Math.PI / 2 },
  up: { dc: 0, dr: -1, angle: Math.PI },
  right: { dc: 1, dr: 0, angle: (Math.PI * 3) / 2 },
};

/**
 * Controls the 90-degree clockwise gravity rotation triggered every 5th valid gameplay action.
 */
export class GravityController {
  constructor() {
    this.reset();
  }

  reset() {
    this.index = 0;
    this.validActions = 0;
    this.rotationCount = 0;
    this.visualAngle = 0;
    this.targetAngle = 0;
    this.shiftFlash = 0;
  }

  get direction() {
    return GRAVITY_SEQUENCE[this.index];
  }

  get actionsUntilShift() {
    const rem = this.validActions % 5;
    return rem === 0 && this.validActions > 0 ? 5 : 5 - rem;
  }

  getVector() {
    const v = GRAVITY_VECTORS[this.direction];
    return { dc: v.dc, dr: v.dr };
  }

  getAntiVector() {
    const v = GRAVITY_VECTORS[this.direction];
    return { dc: -v.dc, dr: -v.dr };
  }

  /**
   * Registers exactly one valid gameplay action.
   * Rotates gravity 90° clockwise on every 5th valid action.
   * @returns {{ rotated: boolean, direction: string }}
   */
  registerAction() {
    this.validActions += 1;
    let rotated = false;

    if (this.validActions > 0 && this.validActions % 5 === 0) {
      this.index = (this.index + 1) % GRAVITY_SEQUENCE.length;
      this.rotationCount += 1;
      this.targetAngle += Math.PI / 2;
      this.shiftFlash = 1;
      rotated = true;
    }

    return { rotated, direction: this.direction };
  }

  /**
   * Smoothly animates gravity rotation angle and shift visual flash.
   * @param {number} dt
   */
  update(dt) {
    const diff = this.targetAngle - this.visualAngle;
    if (Math.abs(diff) > 0.001) {
      this.visualAngle += diff * Math.min(1, dt * 10);
    } else {
      this.visualAngle = this.targetAngle;
    }
    if (this.shiftFlash > 0) {
      this.shiftFlash = Math.max(0, this.shiftFlash - dt * 1.8);
    }
  }

  /**
   * Slides movable amber counterweights along open shaft tiles under current gravity,
   * then updates pressure switches and linked amber gates.
   * @param {Array<{ id: string, col: number, row: number }>} blocks
   * @param {object[][]} grid
   */
  stepMovableObjects(blocks, grid) {
    if (!grid || !grid.length) return;
    const rows = grid.length;
    const cols = grid[0].length;
    const vec = this.getVector();

    const isOccupiedByOther = (col, row, self) =>
      blocks.some((b) => b !== self && b.col === col && b.row === row);

    const canEnter = (col, row, self) => {
      if (col < 0 || col >= cols || row < 0 || row >= rows) return false;
      if (isOccupiedByOther(col, row, self)) return false;
      const cell = grid[row][col];
      if (!cell) return false;
      return cell.type === 'empty' || cell.type === 'switch';
    };

    // Sort blocks furthest in gravity direction first so stacked blocks slide cleanly
    const sorted = [...blocks].sort((a, b) => {
      const scoreA = a.col * vec.dc + a.row * vec.dr;
      const scoreB = b.col * vec.dc + b.row * vec.dr;
      return scoreB - scoreA;
    });

    for (const block of sorted) {
      let moved = true;
      let safety = cols + rows;
      while (moved && safety-- > 0) {
        const nc = block.col + vec.dc;
        const nr = block.row + vec.dr;
        if (canEnter(nc, nr, block)) {
          block.col = nc;
          block.row = nr;
        } else {
          moved = false;
        }
      }
    }

    // Update pressure switches & linked amber gates
    const activeChannels = new Set();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (cell.type === 'switch') {
          cell.pressed = blocks.some((b) => b.col === c && b.row === r);
          if (cell.pressed) {
            activeChannels.add(cell.channelId || 'A');
          }
        }
      }
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (cell.type === 'gate') {
          cell.isOpen = activeChannels.has(cell.channelId || 'A');
        }
      }
    }
  }
}
