import { getLevelById } from './levels.js';
import { activateMechanism, drawMechanismCell, isInteractiveCell } from './physics.js';
import { GravityController } from './gravity.js';
import { VaporSimulator } from './vapor.js';
import { AlchemyProcessor } from './alchemy.js';
import { TemperatureController } from './temperature.js';
import { ResinManager } from './resin.js';
import { ScoringManager } from './scoring.js';

const DIR_VECTORS = [
  { dx: 0, dy: -1 }, // 0: North
  { dx: 1, dy: 0 },  // 1: East
  { dx: 0, dy: 1 },  // 2: South
  { dx: -1, dy: 0 }, // 3: West
];

/**
 * Central gameplay state and procedural Canvas board renderer.
 * Coordinates grid tiles, selection, live status, and level lifecycle.
 */
export class GameController {
  /**
   * @param {object} deps
   */
  constructor({ ui, progression, audio = null }) {
    this.ui = ui;
    this.progression = progression;
    this.audio = audio;

    this.level = null;
    this.cols = 6;
    this.rows = 5;
    this.grid = [];
    this.selected = null;

    this.status = 'idle'; // 'idle' | 'playing' | 'paused' | 'won' | 'lost'
    this.flowActive = false;
    this.actions = 0;
    this.elapsedTime = 0;
    this.hintsUsed = 0;
    this.gravityController = new GravityController();
    this.vaporSim = new VaporSimulator();
    this.alchemy = new AlchemyProcessor();
    this.temperatureCtrl = new TemperatureController();
    this.resinManager = new ResinManager();
    this.overheatedEver = false;
    this.resinContaminated = false;
    this.score = 0;

    this.particles = [];
    this.movableBlocks = [];
    this.transitionAlpha = 0;
    this._boardRect = { x: 0, y: 0, size: 480, tileSize: 64 };
  }

  /**
   * Loads and initializes a level cleanly from its static definition.
   * @param {number} levelId
   */
  loadLevel(levelId) {
    const def = getLevelById(levelId);
    this.level = def;
    this.cols = def.cols;
    this.rows = def.rows;
    this.status = 'playing';
    this.flowActive = false;
    this.actions = 0;
    this.elapsedTime = 0;
    this.hintsUsed = 0;
    this.gravityController.reset();
    this.overheatedEver = false;
    this.resinContaminated = false;
    this.score = 0;
    this.selected = null;
    this.particles = [];
    this.celebrationParticles = [];
    this.transitionAlpha = 1;
    this._coreReadyNotified = false;

    this.grid = Array.from({ length: this.rows }, (_, row) =>
      Array.from({ length: this.cols }, (_, col) => ({
        col,
        row,
        type: 'empty',
        ports: [false, false, false, false],
        rotation: 0,
        locked: true,
        fraction: 'mixed',
        valveDirs: [1, 2],
        valveIndex: 0,
        channelId: 'A',
        isOpen: false,
        pressed: false,
        flaskId: null,
        targetFraction: 'pure',
        fill: 0,
        purity: 100,
        temperature: 26,
        maxTemp: 120,
        active: false,
        targetIds: [],
        resinHardened: false,
        coreActivated: false,
        receivingFlow: false,
      }))
    );

    for (const tileDef of def.tiles || []) {
      if (tileDef.row >= 0 && tileDef.row < this.rows && tileDef.col >= 0 && tileDef.col < this.cols) {
        Object.assign(this.grid[tileDef.row][tileDef.col], structuredClone(tileDef));
      }
    }

    this.movableBlocks = (def.movableBlocks || []).map((b) => ({ ...b }));
    this.gravityController.stepMovableObjects(this.movableBlocks, this.grid);
    this.resinManager.reset(def.resinEmitters || []);

    this.ui?.hideAllOverlays();
    const introHint = def.tutorial?.[0] || def.objective;
    this.ui?.setHintMessage(introHint);
    this.syncHUD();
  }

  restartLevel() {
    if (this.level) {
      this.loadLevel(this.level.id);
      this.ui?.showToast('Chamber reset');
    }
  }

  pause() {
    if (this.status !== 'playing') return;
    this.status = 'paused';
    this.ui?.showOverlay('pause');
  }

  resume() {
    if (this.status !== 'paused') return;
    this.status = 'playing';
    this.ui?.hideAllOverlays();
  }

  toggleFlow() {
    if (this.status !== 'playing') return;
    this.flowActive = !this.flowActive;
    this.audio?.playFlowToggle(this.flowActive);
    this.syncHUD();
  }

  handleCellPointer(col, row, { activateImmediately = false } = {}) {
    if (this.status !== 'playing') return;
    const cell = this.grid[row]?.[col];
    if (!cell) return;

    const alreadySelected = this.selected && this.selected.col === col && this.selected.row === row;
    this.selected = { col, row };

    if (activateImmediately || alreadySelected) {
      this.activateSelected();
    } else if (isInteractiveCell(cell)) {
      this.ui?.showToast('Tap or click again to activate', 1100);
    }
  }

  moveSelection(dc, dr) {
    if (this.status !== 'playing') return;
    if (!this.selected) {
      this.selected = { col: 0, row: 0 };
      return;
    }
    const nextCol = Math.max(0, Math.min(this.cols - 1, this.selected.col + dc));
    const nextRow = Math.max(0, Math.min(this.rows - 1, this.selected.row + dr));
    this.selected = { col: nextCol, row: nextRow };
  }

  activateSelected() {
    if (this.status !== 'playing' || !this.selected) return false;
    const cell = this.grid[this.selected.row]?.[this.selected.col];
    const result = activateMechanism(cell, this.grid);
    if (!result.changed) return false;

    if (result.kind === 'core') {
      const evalRes = this.alchemy.evaluateCompletion(this.getFlasks(), this.level, cell);
      if (evalRes.readyForCore) {
        cell.coreActivated = true;
      } else {
        this.ui?.showToast('Fill all flasks to target purity before igniting Core!', 1600);
        return true;
      }
    }

    this.audio?.playRotate();
    this.recordValidAction();
    if (result.message) {
      this.ui?.showToast(result.message, 1200);
    }
    this.syncHUD();
    return true;
  }

  recordValidAction() {
    this.actions += 1;
    const shift = this.gravityController.registerAction();
    if (shift.rotated) {
      this.gravityController.stepMovableObjects(this.movableBlocks, this.grid);
      this.audio?.playGravityShift();
      this.ui?.showToast(`Gravity rotated clockwise → ${shift.direction.toUpperCase()}`, 1600);
    }
    if (this.level?.maxActions && this.actions > this.level.maxActions) {
      this.triggerGameOver(`Action limit exceeded (${this.level.maxActions} actions).`);
    }
  }

  requestHint() {
    if (this.status !== 'playing') return;
    this.hintsUsed += 1;

    const freeLeft = Math.max(0, (this.level?.freeHints ?? 1) - this.hintsUsed);
    const hintText = this._computeTacticalHint();
    const suffix = this.hintsUsed > (this.level?.freeHints ?? 1)
      ? ' (-40 score penalty)'
      : ` (${freeLeft} free hint${freeLeft === 1 ? '' : 's'} left)`;

    this.ui?.setHintMessage(`Hint: ${hintText}`);
    this.ui?.showToast(`Hint applied${suffix}`, 1800);
  }

  _computeTacticalHint() {
    // 1. Check for critical/warning flask temperature
    const flasks = this.getFlasks();
    const hotFlask = flasks.find((f) => f.temperature >= 70);
    if (hotFlask) {
      return `Flask ${hotFlask.flaskId || ''} is heating (${Math.round(hotFlask.temperature)}°C). Activate an adjacent Cooling Valve (❄) or Flow Regulator (REG).`;
    }

    // 2. Check for hardened resin clogs
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.grid[r][c].resinHardened) {
          return `Resin clogged conduit at (${c + 1}, ${r + 1}). Use a nearby Purge Valve (CLR) or route around it.`;
        }
      }
    }

    // 3. Check Eternal Core readiness in Level 6
    const core = this.getCoreCell();
    if (core && this.level?.requiresCore) {
      const evalRes = this.alchemy.evaluateCompletion(flasks, this.level, core);
      if (evalRes.readyForCore && !core.coreActivated) {
        return `All flasks are pure! Select and activate the Eternal Alembic Core at (${core.col + 1}, ${core.row + 1}).`;
      }
    }

    // 4. Level-specific step hint or flow ignition reminder
    const hints = this.level?.hints || this.level?.tutorial || [];
    if (hints.length > 0) {
      const idx = Math.min(hints.length - 1, this.hintsUsed - 1);
      return hints[idx];
    }

    return this.flowActive
      ? 'Trace the glowing vapor stream and adjust valves to guide separated fractions into matching flasks.'
      : 'Align rotatable conduits toward the Condensation Chamber, then press Space or Ignite Flow.';
  }

  triggerGameOver(reason) {
    if (this.status === 'lost' || this.status === 'won') return;
    this.status = 'lost';
    this.flowActive = false;
    this.ui?.showGameOver(reason);
  }

  getFlasks() {
    const flasks = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.grid[r][c].type === 'flask') flasks.push(this.grid[r][c]);
      }
    }
    return flasks;
  }

  getOverallPurity() {
    const flasks = this.getFlasks();
    if (!flasks.length) return 100;
    const sum = flasks.reduce((acc, f) => acc + f.purity, 0);
    return sum / flasks.length;
  }

  getMaxFlaskTemp() {
    const flasks = this.getFlasks();
    if (!flasks.length) return 26;
    return Math.max(...flasks.map((f) => f.temperature));
  }

  getResinDangerStatus() {
    let hardenedCount = 0;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.grid[r][c].resinHardened) hardenedCount++;
      }
    }
    const activeDrips = this.resinManager.drips.length;
    if (hardenedCount >= 2 || activeDrips >= 2) {
      return { level: 'high', label: `High (${hardenedCount})` };
    }
    if (hardenedCount === 1 || activeDrips === 1 || (this.level?.resinEmitters?.length || 0) > 0) {
      return { level: 'medium', label: hardenedCount > 0 ? `Clog (${hardenedCount})` : 'Watch' };
    }
    return { level: 'low', label: 'Clear' };
  }

  getHUDSnapshot() {
    const resin = this.getResinDangerStatus();
    return {
      levelId: this.level?.id || 1,
      difficulty: this.level?.difficulty || 'Easy',
      levelName: this.level?.name || '',
      objective: this.level?.objective || '',
      minPurity: this.level?.minPurity || 70,
      actions: this.actions,
      maxActions: this.level?.maxActions || null,
      gravity: this.gravityController.direction,
      untilShift: this.gravityController.actionsUntilShift,
      maxFlaskTemp: this.getMaxFlaskTemp(),
      resinDangerLevel: resin.level,
      resinDangerLabel: resin.label,
      purity: this.getOverallPurity(),
      score: this.score,
      flowActive: this.flowActive,
    };
  }

  syncHUD() {
    this.ui?.updateHUD(this.getHUDSnapshot());
  }

  getCoreCell() {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.grid[r][c].type === 'core') return this.grid[r][c];
      }
    }
    return null;
  }

  completeLevel() {
    if (this.status !== 'playing') return;
    this.status = 'won';
    this.flowActive = false;
    const purity = this.getOverallPurity();
    const breakdown = ScoringManager.calculate({
      purity,
      minPurity: this.level.minPurity,
      actions: this.actions,
      parActions: this.level.parActions || 10,
      overheatedEver: this.overheatedEver,
      resinContaminated: this.resinContaminated,
      hintsUsed: this.hintsUsed,
      freeHints: this.level.freeHints ?? 1,
      timeSeconds: this.elapsedTime,
      targetTime: this.level.targetTime || 120,
    });
    const summary = {
      levelId: this.level.id,
      purity,
      actions: this.actions,
      timeSeconds: this.elapsedTime,
      bonusPoints: breakdown.bonusPoints,
      totalScore: breakdown.totalScore,
      stars: breakdown.stars,
      isFinalVictory: this.level.id === 6,
    };
    this.score = summary.totalScore;
    this.progression?.recordCompletion(this.level.id, {
      score: summary.totalScore,
      purity: summary.purity,
      timeSeconds: summary.timeSeconds,
      stars: summary.stars,
    });
    if (summary.isFinalVictory) {
      this.progression?.unlockAllLevels();
      this.audio?.playVictory();
    } else {
      this.audio?.playLevelComplete();
    }
    this._spawnCelebrationBurst();
    this.syncHUD();
    this.ui?.showCompletion(summary);
  }

  _spawnCelebrationBurst() {
    this.celebrationParticles = [];
    const { x, y, width, height } = this._boardRect;
    const cx = x + width / 2;
    const cy = y + height / 2;
    const colors = ['#FFD88A', '#B7F5C7', '#8CE7E8', '#E9A23B'];
    for (let i = 0; i < 42; i++) {
      const ang = (Math.PI * 2 * i) / 42 + Math.random() * 0.15;
      const spd = 70 + Math.random() * 140;
      this.celebrationParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1.5 + Math.random() * 0.7,
        maxLife: 2.2,
        r: 3 + Math.random() * 3.5,
        color: colors[i % colors.length],
      });
    }
  }

  update(dt) {
    if (this.transitionAlpha > 0) {
      this.transitionAlpha = Math.max(0, this.transitionAlpha - dt * 2.5);
    }
    for (let i = (this.celebrationParticles?.length || 0) - 1; i >= 0; i--) {
      const p = this.celebrationParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 90 * dt;
      p.life -= dt;
      if (p.life <= 0) this.celebrationParticles.splice(i, 1);
    }
    this.gravityController.update(dt);
    if (this.status !== 'playing') return;

    let reachedFlasks = [];
    if (this.flowActive) {
      this.elapsedTime += dt;
      const flowResult = this.vaporSim.solveFlow(this.grid, this.gravityController.direction);
      reachedFlasks = flowResult.reachedFlasks;
      this.vaporSim.updateParticles(this.particles, dt);
      const alchRes = this.alchemy.processDeliveries(reachedFlasks, dt);
      if (reachedFlasks.length > 0) {
        this.audio?.playBubble();
      }
      if (alchRes.contaminated) {
        this.resinContaminated = true;
      }
    } else {
      this.vaporSim.activeEdges = [];
      this.particles = [];
    }

    const tempState = this.temperatureCtrl.update(
      this.grid,
      reachedFlasks,
      dt,
      this.level?.heatMultiplier || 1
    );
    if (tempState.anyCritical) {
      this.overheatedEver = true;
      this.audio?.playWarning();
    } else if (tempState.anyWarning) {
      this.audio?.playWarning();
    }
    if (tempState.overheatedFlask) {
      this.overheatedEver = true;
      this.triggerGameOver(
        `Flask ${tempState.overheatedFlask.flaskId || ''} overheated (${Math.round(tempState.overheatedFlask.temperature)}°C)! Engage Cooling Valves or Flow Regulators.`
      );
      return;
    }

    if (this.flowActive) {
      const resinRes = this.resinManager.update(
        this.grid,
        this.gravityController.getVector(),
        this.movableBlocks,
        dt
      );
      if (resinRes.hardenedCells.length > 0) {
        this.audio?.playResinImpact();
        this.ui?.showToast('Resin hardened on a conduit!', 1400);
      }
      if (resinRes.hitActiveVapor) {
        this.resinContaminated = true;
      }
    }

    const flasks = this.getFlasks();
    const contaminatedFull = flasks.find((f) => f.fill >= 99.5 && f.purity < (this.level?.minPurity || 70));
    if (contaminatedFull) {
      this.triggerGameOver(
        `Flask ${contaminatedFull.flaskId || ''} filled with contaminated elixir (${Math.round(contaminatedFull.purity)}% purity, needs ${this.level.minPurity}%). Route vapor through the Condensation Chamber cleanly!`
      );
      return;
    }

    const evalRes = this.alchemy.evaluateCompletion(flasks, this.level, this.getCoreCell());
    if (evalRes.completed) {
      this.completeLevel();
      return;
    }

    if (evalRes.readyForCore && this.level?.requiresCore && !this._coreReadyNotified) {
      this._coreReadyNotified = true;
      this.ui?.showToast('Flasks pure! Activate the Eternal Alembic Core!', 2400);
    }

    // Live projected score preview in HUD
    this.score = ScoringManager.calculate({
      purity: evalRes.averagePurity,
      minPurity: this.level?.minPurity || 70,
      actions: this.actions,
      parActions: this.level?.parActions || 10,
      overheatedEver: this.overheatedEver,
      resinContaminated: this.resinContaminated,
      hintsUsed: this.hintsUsed,
      freeHints: this.level?.freeHints ?? 1,
      timeSeconds: this.elapsedTime,
      targetTime: this.level?.targetTime || 120,
    }).totalScore;

    this.syncHUD();
  }

  /**
   * Computes pixel layout for the centered grid inside the Canvas.
   */
  computeBoardMetrics(width, height) {
    const pad = 16;
    const availW = Math.max(100, width - pad * 2);
    const availH = Math.max(100, height - pad * 2);
    const tileSize = Math.floor(Math.min(availW / this.cols, availH / this.rows));
    const boardW = tileSize * this.cols;
    const boardH = tileSize * this.rows;
    const x = Math.floor((width - boardW) / 2);
    const y = Math.floor((height - boardH) / 2);
    this._boardRect = { x, y, width: boardW, height: boardH, tileSize };
    return this._boardRect;
  }

  screenToGrid(px, py) {
    const { x, y, width, height, tileSize } = this._boardRect;
    if (px < x || py < y || px >= x + width || py >= y + height || tileSize <= 0) {
      return null;
    }
    const col = Math.floor((px - x) / tileSize);
    const row = Math.floor((py - y) / tileSize);
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) return null;
    return { col, row };
  }

  /**
   * Renders the chamber grid, mechanisms, and subtle ambient overlays.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   * @param {number} elapsed
   */
  render(ctx, width, height, elapsed) {
    if (!this.level) return;
    const { x, y, width: bw, height: bh, tileSize } = this.computeBoardMetrics(width, height);

    // Board stone backing
    ctx.save();
    ctx.fillStyle = '#1d1410';
    ctx.strokeStyle = 'rgba(233, 162, 59, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - 6, y - 6, bw + 12, bh + 12, 12);
    ctx.fill();
    ctx.stroke();

    // Cells
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cx = x + c * tileSize;
        const cy = y + r * tileSize;
        const cell = this.grid[r][c];
        drawMechanismCell(ctx, cell, cx, cy, tileSize, elapsed);
      }
    }

    // Vapor stream particles & resin drips
    this.vaporSim.renderParticles(ctx, this.particles, this._boardRect);
    this.resinManager.render(ctx, this._boardRect, elapsed);

    // Movable amber counterweights
    for (const block of this.movableBlocks) {
      const bx = x + block.col * tileSize + 6;
      const by = y + block.row * tileSize + 6;
      const bs = tileSize - 12;
      ctx.fillStyle = '#9B570F';
      ctx.strokeStyle = '#FFD88A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, bs, bs, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF1D6';
      ctx.font = `bold ${Math.max(10, Math.floor(tileSize * 0.22))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('◆', bx + bs / 2, by + bs / 2);
    }

    // Gravity rotation compass badge
    this._drawGravityCompass(ctx, width - 30, 30);

    // Selection highlight
    if (this.selected) {
      const sx = x + this.selected.col * tileSize;
      const sy = y + this.selected.row * tileSize;
      ctx.strokeStyle = '#FFD88A';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(sx + 2, sy + 2, tileSize - 4, tileSize - 4);
    }

    // Smooth entry fade & celebration particles
    for (const p of this.celebrationParticles || []) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (this.transitionAlpha > 0) {
      ctx.fillStyle = `rgba(23, 18, 15, ${this.transitionAlpha})`;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }

  _drawGravityCompass(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(23, 18, 15, 0.85)';
    ctx.strokeStyle = this.gravityController.shiftFlash > 0 ? '#8CE7E8' : 'rgba(233, 162, 59, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.rotate(this.gravityController.visualAngle);
    ctx.fillStyle = '#FFD88A';
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(-6, -4);
    ctx.lineTo(0, -1);
    ctx.lineTo(6, -4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export { DIR_VECTORS };
