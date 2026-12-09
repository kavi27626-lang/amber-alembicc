/**
 * Core Canvas & Game Loop Engine.
 * Manages high-DPI Canvas sizing, delta-time requestAnimationFrame loop,
 * and registered render/update callbacks.
 */
export class Engine {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.width = 600;
    this.height = 600;
    this.dpr = 1;

    this._running = false;
    this._rafId = null;
    this._lastTime = 0;
    this._updateCallbacks = [];
    this._renderCallbacks = [];

    this._handleResize = this.resize.bind(this);
    if (typeof window !== 'undefined' && this.canvas) {
      window.addEventListener('resize', this._handleResize);
      this.resize();
    }
  }

  /**
   * Registers a per-frame update callback receiving delta time in seconds.
   * @param {(dt: number, elapsed: number) => void} fn
   */
  onUpdate(fn) {
    this._updateCallbacks.push(fn);
  }

  /**
   * Registers a per-frame render callback receiving 2D context and logical size.
   * @param {(ctx: CanvasRenderingContext2D, width: number, height: number) => void} fn
   */
  onRender(fn) {
    this._renderCallbacks.push(fn);
  }

  /**
   * Synchronizes backing store dimensions with CSS layout size and devicePixelRatio.
   */
  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const cssWidth = Math.max(1, Math.floor(rect.width || 600));
    const cssHeight = Math.max(1, Math.floor(rect.height || 600));
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    this.width = cssWidth;
    this.height = cssHeight;
    this.dpr = dpr;

    const targetW = Math.round(cssWidth * dpr);
    const targetH = Math.round(cssHeight * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
  }

  /**
   * Starts the requestAnimationFrame loop.
   */
  start() {
    if (this._running) return;
    this._running = true;
    this._lastTime = performance.now();
    this._elapsed = 0;

    const tick = (now) => {
      if (!this._running) return;
      const rawDt = (now - this._lastTime) / 1000;
      this._lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      this._elapsed += dt;

      for (const fn of this._updateCallbacks) {
        fn(dt, this._elapsed);
      }

      if (this.ctx) {
        this.ctx.save();
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.ctx.clearRect(0, 0, this.width, this.height);
        for (const fn of this._renderCallbacks) {
          fn(this.ctx, this.width, this.height, this._elapsed);
        }
        this.ctx.restore();
      }

      this._rafId = requestAnimationFrame(tick);
    };

    this._rafId = requestAnimationFrame(tick);
  }

  /**
   * Stops the animation loop and removes resize listeners.
   */
  destroy() {
    this._running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this._handleResize);
    }
  }
}
