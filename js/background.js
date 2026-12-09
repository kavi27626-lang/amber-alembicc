/**
 * Animated procedural cavern background renderer for #bg-canvas.
 * Draws fossilized amber formations, glowing crystals, stalactites, and drifting motes.
 */
export class CavernBackground {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.width = 1280;
    this.height = 720;
    this.dpr = 1;
    this.time = 0;

    this.motes = this._createMotes(48);
    this.crystals = this._createCrystals();

    this._handleResize = this.resize.bind(this);
    if (typeof window !== 'undefined' && this.canvas) {
      window.addEventListener('resize', this._handleResize);
      this.resize();
    }
  }

  _createMotes(count) {
    const motes = [];
    for (let i = 0; i < count; i++) {
      motes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1 + Math.random() * 2.5,
        vy: 0.008 + Math.random() * 0.018,
        vx: (Math.random() - 0.5) * 0.006,
        phase: Math.random() * Math.PI * 2,
        isCyan: i % 7 === 0,
      });
    }
    return motes;
  }

  _createCrystals() {
    return [
      { x: 0.07, y: 0.88, w: 34, h: 96, tilt: -0.22, glow: 0.9 },
      { x: 0.11, y: 0.92, w: 24, h: 68, tilt: 0.14, glow: 0.7 },
      { x: 0.88, y: 0.90, w: 36, h: 108, tilt: 0.18, glow: 0.95 },
      { x: 0.93, y: 0.93, w: 22, h: 62, tilt: -0.15, glow: 0.7 },
      { x: 0.16, y: 0.07, w: 20, h: 72, tilt: 0.1, glow: 0.65, hanging: true },
      { x: 0.84, y: 0.06, w: 24, h: 82, tilt: -0.12, glow: 0.75, hanging: true },
    ];
  }

  resize() {
    if (!this.canvas) return;
    this.width = Math.max(1, window.innerWidth || 1280);
    this.height = Math.max(1, window.innerHeight || 720);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  /**
   * Advances and renders the cavern backdrop.
   * @param {number} dt
   */
  updateAndRender(dt) {
    this.time += dt;
    for (const m of this.motes) {
      m.y -= m.vy * dt;
      m.x += Math.sin(this.time * 0.7 + m.phase) * 0.004 * dt + m.vx * dt;
      if (m.y < -0.04) {
        m.y = 1.04;
        m.x = Math.random();
      }
      if (m.x < -0.04) m.x = 1.04;
      if (m.x > 1.04) m.x = -0.04;
    }

    if (!this.ctx) return;
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Deep cavern gradient
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.28, w * 0.04, w * 0.5, h * 0.55, Math.max(w, h) * 0.85);
    bg.addColorStop(0, '#39251B');
    bg.addColorStop(0.45, '#221611');
    bg.addColorStop(1, '#17120F');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle volumetric amber light shafts
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 3; i++) {
      const sway = Math.sin(this.time * 0.25 + i * 1.9) * 30;
      const sx = w * (0.25 + i * 0.25) + sway;
      const beam = ctx.createLinearGradient(sx, 0, sx + 80, h * 0.85);
      beam.addColorStop(0, 'rgba(255, 216, 138, 0.06)');
      beam.addColorStop(0.5, 'rgba(233, 162, 59, 0.03)');
      beam.addColorStop(1, 'rgba(23, 18, 15, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(sx - 50, 0);
      ctx.lineTo(sx + 60, 0);
      ctx.lineTo(sx + 200, h);
      ctx.lineTo(sx - 120, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Cavern silhouette stalactites & ledges
    this._drawCavernFraming(ctx, w, h);

    // Glowing amber crystals
    for (const c of this.crystals) {
      this._drawCrystal(ctx, c, w, h);
    }

    // Floating resin embers and ether motes
    for (const m of this.motes) {
      const alpha = 0.28 + 0.35 * (0.5 + 0.5 * Math.sin(this.time * 2.1 + m.phase));
      ctx.fillStyle = m.isCyan
        ? `rgba(140, 231, 232, ${alpha * 0.85})`
        : `rgba(255, 216, 138, ${alpha})`;
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawCavernFraming(ctx, w, h) {
    ctx.fillStyle = '#120D0B';
    // Top cavern ridge
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h * 0.08);
    ctx.lineTo(w * 0.86, h * 0.04);
    ctx.lineTo(w * 0.72, h * 0.11);
    ctx.lineTo(w * 0.54, h * 0.03);
    ctx.lineTo(w * 0.32, h * 0.09);
    ctx.lineTo(w * 0.15, h * 0.04);
    ctx.lineTo(0, h * 0.1);
    ctx.closePath();
    ctx.fill();

    // Bottom cavern floor
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.9);
    ctx.lineTo(w * 0.18, h * 0.94);
    ctx.lineTo(w * 0.38, h * 0.97);
    ctx.lineTo(w * 0.68, h * 0.96);
    ctx.lineTo(w * 0.88, h * 0.91);
    ctx.lineTo(w, h * 0.93);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  _drawCrystal(ctx, c, w, h) {
    const cx = c.x * w;
    const cy = c.y * h;
    const pulse = 0.75 + 0.25 * Math.sin(this.time * 1.6 + c.x * 12);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(c.tilt);
    if (c.hanging) {
      ctx.scale(1, -1);
    }

    // Aura glow
    const glow = ctx.createRadialGradient(0, -c.h * 0.45, 4, 0, -c.h * 0.45, c.h * 1.1);
    glow.addColorStop(0, `rgba(233, 162, 59, ${0.26 * c.glow * pulse})`);
    glow.addColorStop(1, 'rgba(233, 162, 59, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -c.h * 0.45, c.h * 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Crystal prism
    const body = ctx.createLinearGradient(-c.w * 0.5, 0, c.w * 0.5, -c.h);
    body.addColorStop(0, '#9B570F');
    body.addColorStop(0.55, '#E9A23B');
    body.addColorStop(1, '#FFD88A');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-c.w * 0.48, 0);
    ctx.lineTo(-c.w * 0.35, -c.h * 0.75);
    ctx.lineTo(0, -c.h);
    ctx.lineTo(c.w * 0.38, -c.h * 0.72);
    ctx.lineTo(c.w * 0.48, 0);
    ctx.closePath();
    ctx.fill();

    // Specular facet
    ctx.fillStyle = `rgba(255, 241, 214, ${0.28 * pulse})`;
    ctx.beginPath();
    ctx.moveTo(0, -c.h);
    ctx.lineTo(-c.w * 0.35, -c.h * 0.75);
    ctx.lineTo(-c.w * 0.08, 0);
    ctx.lineTo(0.08 * c.w, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  destroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this._handleResize);
    }
  }
}
