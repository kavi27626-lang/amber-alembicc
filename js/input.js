/**
 * Unified desktop & mobile input handler for Amber Alembic.
 * Supports mouse selection/activation, touch tap-to-rotate without double triggers,
 * and keyboard shortcuts (Space, R, H, Escape, Arrow navigation, Enter).
 */
export class InputController {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('./game.js').GameController} game
   * @param {import('./ui.js').UIManager} ui
   */
  constructor(canvas, game, ui) {
    this.canvas = canvas;
    this.game = game;
    this.ui = ui;
    this._lastTouchTime = 0;

    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);

    if (this.canvas) {
      this.canvas.addEventListener('pointerdown', this._onPointerDown);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onKeyDown);
    }
  }

  _handlePointerDown(e) {
    if (this.game.status !== 'playing') return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;

    const now = performance.now();
    if (e.pointerType === 'touch') {
      if (now - this._lastTouchTime < 140) return;
      this._lastTouchTime = now;
    }

    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const coords = this.game.screenToGrid(px, py);
    if (!coords) return;

    const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
    this.game.handleCellPointer(coords.col, coords.row, { activateImmediately: isTouch });
  }

  _handleKeyDown(e) {
    if (e.key === 'Escape') {
      const openModal = document.querySelector('.modal-backdrop:not(.hidden)');
      if (openModal && !openModal.id.startsWith('overlay-')) {
        openModal.classList.add('hidden');
        return;
      }
      if (this.game.status === 'playing') {
        this.game.pause();
      } else if (this.game.status === 'paused') {
        this.game.resume();
      }
      return;
    }

    if (this.game.status !== 'playing') return;

    switch (e.key) {
      case ' ':
      case 'Spacebar':
        e.preventDefault();
        this.game.toggleFlow();
        break;
      case 'r':
      case 'R':
        e.preventDefault();
        this.game.restartLevel();
        break;
      case 'h':
      case 'H':
        e.preventDefault();
        this.game.requestHint();
        break;
      case 'Enter':
        e.preventDefault();
        this.game.activateSelected();
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.game.moveSelection(0, -1);
        break;
      case 'ArrowDown':
        e.preventDefault();
        this.game.moveSelection(0, 1);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        this.game.moveSelection(-1, 0);
        break;
      case 'ArrowRight':
        e.preventDefault();
        this.game.moveSelection(1, 0);
        break;
      default:
        break;
    }
  }

  destroy() {
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown);
    }
  }
}
