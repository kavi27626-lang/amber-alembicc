import { Engine } from './engine.js';

/**
 * Bootstrap entry point for Amber Alembic.
 */
function initApp() {
  const gameCanvas = document.getElementById('game-canvas');
  if (!gameCanvas) return;

  const engine = new Engine(gameCanvas);
  let pulse = 0;

  engine.onUpdate((dt) => {
    pulse += dt * 1.4;
  });

  engine.onRender((ctx, width, height) => {
    const cx = width / 2;
    const cy = height / 2;
    const glowRadius = Math.min(width, height) * (0.28 + Math.sin(pulse) * 0.02);

    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, glowRadius);
    grad.addColorStop(0, 'rgba(255, 216, 138, 0.35)');
    grad.addColorStop(0.55, 'rgba(233, 162, 59, 0.16)');
    grad.addColorStop(1, 'rgba(23, 18, 15, 0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(233, 162, 59, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(width, height) * 0.18, 0, Math.PI * 2);
    ctx.stroke();
  });

  engine.start();
  window.__AMBER_ALEMBIC__ = { engine };
}

document.addEventListener('DOMContentLoaded', initApp);
