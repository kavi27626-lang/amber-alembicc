import { DIR_OFFSET, OPPOSITE_DIR, getEffectivePorts } from './physics.js';

const GRAVITY_TO_DIR = {
  up: 0,
  right: 1,
  down: 2,
  left: 3,
};

/**
 * Computes active vapor flow paths across the grid from all boilers.
 * Respects port connectivity, directional valves, condensers, gates, resin clogs,
 * flow regulators, and heating zones.
 */
export class VaporSimulator {
  constructor() {
    this.activeEdges = [];
  }

  /**
   * Traces vapor flow from all boilers through valid connected channels.
   * @param {object[][]} grid
   * @param {string} gravityDirection - 'down' | 'left' | 'up' | 'right'
   * @returns {{ activeEdges: Array, reachedFlasks: Array }}
   */
  solveFlow(grid, gravityDirection = 'down') {
    const rows = grid.length;
    const cols = grid[0]?.length || 0;
    const gravityDir = GRAVITY_TO_DIR[gravityDirection] ?? 2;
    const antiGravityDir = OPPOSITE_DIR[gravityDir];

    // Clear per-tick flow flags
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        cell.receivingFlow = false;
        cell.flowFraction = null;
        cell.flowRegulated = false;
        cell.flowHeated = false;
      }
    }

    this.activeEdges = [];
    const queue = [];
    const visited = new Set();
    const reachedFlasks = [];

    // Seed from boilers
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (cell.type === 'boiler' && !cell.resinHardened) {
          const frac = cell.emitFraction || 'mixed';
          cell.receivingFlow = true;
          cell.flowFraction = frac;
          queue.push({
            col: c,
            row: r,
            inDir: -1,
            fraction: frac,
            regulated: false,
            heated: false,
          });
          visited.add(`${c},${r},${frac}`);
        }
      }
    }

    while (queue.length > 0) {
      const curr = queue.shift();
      const cell = grid[curr.row][curr.col];
      const ports = getEffectivePorts(cell);

      // Determine allowed outgoing directions
      let exitDirs = [0, 1, 2, 3].filter((d) => ports[d] && d !== curr.inDir);

      if (cell.type === 'valve') {
        const dirs = cell.valveDirs && cell.valveDirs.length ? cell.valveDirs : [1, 2];
        const chosenDir = dirs[(cell.valveIndex || 0) % dirs.length];
        exitDirs = exitDirs.filter((d) => d === chosenDir);
      }

      const nextRegulated = curr.regulated || (cell.type === 'regulator' && cell.active);
      const nextHeated = curr.heated || cell.type === 'heater' || (cell.type === 'thermal_pipe' && !nextRegulated);

      for (const dir of exitDirs) {
        const off = DIR_OFFSET[dir];
        const nc = curr.col + off.dc;
        const nr = curr.row + off.dr;
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;

        const neighbor = grid[nr][nc];
        const neighborPorts = getEffectivePorts(neighbor);
        const opp = OPPOSITE_DIR[dir];
        if (!neighborPorts[opp]) continue;

        // Determine outgoing fraction
        let outFraction = curr.fraction;
        if (cell.type === 'condenser') {
          if (curr.fraction === 'mixed') {
            if (dir === antiGravityDir && cell.splitMode !== 'purify') {
              outFraction = 'cyan';
            } else if (dir === gravityDir && cell.splitMode !== 'purify') {
              outFraction = 'amber';
            } else {
              outFraction = 'pure';
            }
          } else if (cell.splitMode === 'purify') {
            outFraction = 'pure';
          }
        }

        // Check adjacent cooler effect along edge
        const cooledByNeighbor = this._hasAdjacentActiveCooler(grid, nc, nr);
        const edgeHeated = nextHeated && !cooledByNeighbor;

        neighbor.receivingFlow = true;
        neighbor.flowFraction = outFraction;
        neighbor.flowRegulated = neighbor.flowRegulated || nextRegulated;
        neighbor.flowHeated = edgeHeated;

        this.activeEdges.push({
          fromCol: curr.col,
          fromRow: curr.row,
          toCol: nc,
          toRow: nr,
          fraction: outFraction,
        });

        if (neighbor.type === 'flask') {
          reachedFlasks.push({
            flask: neighbor,
            fraction: outFraction,
            regulated: nextRegulated,
            heated: edgeHeated,
          });
          continue;
        }

        const stateKey = `${nc},${nr},${outFraction},${nextRegulated ? 1 : 0},${edgeHeated ? 1 : 0}`;
        if (!visited.has(stateKey)) {
          visited.add(stateKey);
          queue.push({
            col: nc,
            row: nr,
            inDir: opp,
            fraction: outFraction,
            regulated: nextRegulated,
            heated: edgeHeated,
          });
        }
      }
    }

    return {
      activeEdges: this.activeEdges,
      reachedFlasks,
    };
  }

  _hasAdjacentActiveCooler(grid, col, row) {
    const rows = grid.length;
    const cols = grid[0]?.length || 0;
    for (const off of DIR_OFFSET) {
      const r = row + off.dr;
      const c = col + off.dc;
      if (r >= 0 && r < rows && c >= 0 && c < cols) {
        const adj = grid[r][c];
        if (adj.type === 'cooler' && adj.active) return true;
      }
    }
    return false;
  }

  /**
   * Spawns and advances visual vapor stream particles along active edges.
   * @param {Array} particles
   * @param {number} dt
   */
  updateParticles(particles, dt) {
    // Advance existing particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.t += dt * 1.9;
      if (p.t >= 1) {
        particles.splice(i, 1);
      }
    }

    // Spawn new particles along active edges
    if (this.activeEdges.length > 0 && particles.length < 90) {
      for (const edge of this.activeEdges) {
        if (Math.random() < Math.min(0.65, dt * 14)) {
          particles.push({
            fromCol: edge.fromCol,
            fromRow: edge.fromRow,
            toCol: edge.toCol,
            toRow: edge.toRow,
            fraction: edge.fraction,
            t: 0,
            radius: 3 + Math.random() * 2.5,
          });
        }
      }
    }
  }

  /**
   * Renders glowing vapor particles in canvas board space.
   */
  renderParticles(ctx, particles, boardRect) {
    const { x, y, tileSize } = boardRect;
    for (const p of particles) {
      const px = x + (p.fromCol + (p.toCol - p.fromCol) * p.t + 0.5) * tileSize;
      const py = y + (p.fromRow + (p.toRow - p.fromRow) * p.t + 0.5) * tileSize;

      ctx.fillStyle =
        p.fraction === 'cyan'
          ? 'rgba(140, 231, 232, 0.9)'
          : p.fraction === 'pure'
          ? 'rgba(183, 245, 199, 0.92)'
          : p.fraction === 'amber'
          ? 'rgba(255, 216, 138, 0.92)'
          : 'rgba(233, 162, 59, 0.72)';

      ctx.beginPath();
      ctx.arc(px, py, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
