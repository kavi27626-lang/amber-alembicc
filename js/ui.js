/**
 * UI Controller handling screen routing, modals, HUD updates,
 * pause menu, completion summary, and game-over presentation.
 */
export class UIManager {
  constructor() {
    this.screens = {
      menu: document.getElementById('screen-menu'),
      levels: document.getElementById('screen-levels'),
      game: document.getElementById('screen-game'),
    };
    this.overlays = {
      pause: document.getElementById('overlay-pause'),
      complete: document.getElementById('overlay-complete'),
      gameover: document.getElementById('overlay-gameover'),
    };
    this._toastTimer = null;
  }

  showScreen(name) {
    Object.entries(this.screens).forEach(([key, el]) => {
      if (el) el.classList.toggle('hidden', key !== name);
    });
  }

  showOverlay(name) {
    Object.entries(this.overlays).forEach(([key, el]) => {
      if (el) el.classList.toggle('hidden', key !== name);
    });
  }

  hideAllOverlays() {
    this.showOverlay(null);
  }

  openModal(id) {
    document.getElementById(id)?.classList.remove('hidden');
  }

  closeModal(id) {
    document.getElementById(id)?.classList.add('hidden');
  }

  showToast(message, durationMs = 2000) {
    const toast = document.getElementById('stage-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove('hidden');
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      toast.classList.add('hidden');
    }, durationMs);
  }

  setHintMessage(message) {
    const el = document.getElementById('hud-hint-text');
    if (el) el.textContent = message;
  }

  /**
   * Synchronizes all live Gameplay HUD metrics from GameController state.
   * @param {object} snapshot
   */
  updateHUD(snapshot) {
    const setText = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };

    setText('hud-level-num', `Level ${snapshot.levelId} / 6`);
    setText('hud-level-diff', snapshot.difficulty);
    setText('hud-level-name', snapshot.levelName);
    setText('hud-objective', snapshot.objective);

    const actionsText = snapshot.maxActions
      ? `${snapshot.actions} / ${snapshot.maxActions}`
      : `${snapshot.actions}`;
    setText('hud-actions', actionsText);

    const arrows = { down: '↓ Down', left: '← Left', up: '↑ Up', right: '→ Right' };
    setText('hud-gravity', `${arrows[snapshot.gravity] || '↓ Down'} (${snapshot.untilShift})`);

    const tempEl = document.getElementById('hud-temp');
    if (tempEl) {
      tempEl.textContent = `${Math.round(snapshot.maxFlaskTemp)}°C`;
      tempEl.className = 'metric-value';
      if (snapshot.maxFlaskTemp >= 95) tempEl.classList.add('danger');
      else if (snapshot.maxFlaskTemp >= 70) tempEl.classList.add('warn');
      else tempEl.classList.add('safe');
    }

    const resinEl = document.getElementById('hud-resin');
    if (resinEl) {
      resinEl.textContent = snapshot.resinDangerLabel;
      resinEl.className = 'metric-value';
      if (snapshot.resinDangerLevel === 'high') resinEl.classList.add('danger');
      else if (snapshot.resinDangerLevel === 'medium') resinEl.classList.add('warn');
      else resinEl.classList.add('safe');
    }

    const purityEl = document.getElementById('hud-purity');
    if (purityEl) {
      purityEl.textContent = `${Math.round(snapshot.purity)}%`;
      purityEl.className = 'metric-value';
      if (snapshot.purity >= snapshot.minPurity) purityEl.classList.add('safe');
      else purityEl.classList.add('cyan');
    }

    setText('hud-score', String(snapshot.score));

    const flowBtn = document.getElementById('btn-flow-toggle');
    if (flowBtn) {
      flowBtn.textContent = snapshot.flowActive ? '⏸ Pause Flow' : '▶ Ignite Flow';
      flowBtn.classList.toggle('active-flow', snapshot.flowActive);
    }
  }

  /**
   * Populates and displays the Level Completion overlay.
   * @param {object} summary
   */
  showCompletion(summary) {
    const title = document.getElementById('complete-title');
    if (title) {
      title.textContent = summary.isFinalVictory
        ? 'ETERNAL AMBER ELIXIR COMPLETE!'
        : `Level ${summary.levelId} Completed!`;
      title.className = summary.isFinalVictory ? 'overlay-title victory' : 'overlay-title';
    }

    const starsEl = document.getElementById('complete-stars');
    if (starsEl) {
      starsEl.textContent = '★'.repeat(summary.stars) + '☆'.repeat(3 - summary.stars);
    }

    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setVal('res-purity', `${Math.round(summary.purity)}%`);
    setVal('res-actions', String(summary.actions));
    setVal('res-time', `${summary.timeSeconds.toFixed(1)}s`);
    setVal('res-bonus', `+${summary.bonusPoints}`);
    setVal('res-score', String(summary.totalScore));
    setVal('res-stars-label', `${summary.stars} / 3 Stars`);

    const nextBtn = document.getElementById('btn-next-level');
    if (nextBtn) {
      nextBtn.classList.toggle('hidden', summary.levelId >= 6);
    }

    const victoryNote = document.getElementById('complete-victory-note');
    if (victoryNote) {
      victoryNote.classList.toggle('hidden', !summary.isFinalVictory);
    }

    this.showOverlay('complete');
  }

  /**
   * Populates and displays the Game Over overlay.
   * @param {string} reason
   */
  showGameOver(reason) {
    const reasonEl = document.getElementById('gameover-reason');
    if (reasonEl) reasonEl.textContent = reason;
    this.showOverlay('gameover');
  }
}
