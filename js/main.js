import { Engine } from './engine.js';
import { CavernBackground } from './background.js';

const appState = {
  soundEnabled: true,
  musicEnabled: true,
  sfxEnabled: true,
  volume: 0.7,
  activeScreen: 'menu',
};

function showScreen(name) {
  appState.activeScreen = name;
  const menuEl = document.getElementById('screen-menu');
  const gameEl = document.getElementById('screen-game');
  if (menuEl) menuEl.classList.toggle('hidden', name !== 'menu');
  if (gameEl) gameEl.classList.toggle('hidden', name !== 'game');
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove('hidden');
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add('hidden');
}

function syncAudioUI() {
  const soundIcon = document.getElementById('menu-sound-icon');
  const soundLabel = document.getElementById('menu-sound-label');
  const musicBtn = document.getElementById('btn-toggle-music');
  const sfxBtn = document.getElementById('btn-toggle-sfx');
  const anyOn = appState.musicEnabled || appState.sfxEnabled;
  if (soundIcon) soundIcon.textContent = anyOn ? '🔊' : '🔇';
  if (soundLabel) soundLabel.textContent = anyOn ? 'Sound On' : 'Muted';
  if (musicBtn) musicBtn.textContent = appState.musicEnabled ? 'On' : 'Off';
  if (sfxBtn) sfxBtn.textContent = appState.sfxEnabled ? 'On' : 'Off';
}

function bindMenuControls(engine) {
  document.getElementById('btn-play')?.addEventListener('click', () => {
    showScreen('game');
    engine.resize();
  });

  document.getElementById('btn-levels')?.addEventListener('click', () => {
    openModal('modal-how-to-play');
  });

  document.getElementById('btn-how-to-play')?.addEventListener('click', () => {
    openModal('modal-how-to-play');
  });

  document.getElementById('btn-settings')?.addEventListener('click', () => {
    openModal('modal-settings');
  });

  document.getElementById('btn-credits')?.addEventListener('click', () => {
    openModal('modal-credits');
  });

  document.getElementById('btn-back-menu-temp')?.addEventListener('click', () => {
    showScreen('menu');
  });

  document.getElementById('btn-menu-sound')?.addEventListener('click', () => {
    const turnOn = !(appState.musicEnabled || appState.sfxEnabled);
    appState.musicEnabled = turnOn;
    appState.sfxEnabled = turnOn;
    syncAudioUI();
  });

  document.getElementById('btn-toggle-music')?.addEventListener('click', () => {
    appState.musicEnabled = !appState.musicEnabled;
    syncAudioUI();
  });

  document.getElementById('btn-toggle-sfx')?.addEventListener('click', () => {
    appState.sfxEnabled = !appState.sfxEnabled;
    syncAudioUI();
  });

  document.getElementById('input-volume')?.addEventListener('input', (e) => {
    appState.volume = Number(e.target.value) / 100;
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeModal(btn.getAttribute('data-close-modal'));
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        backdrop.classList.add('hidden');
      }
    });
  });
}

function initApp() {
  const bgCanvas = document.getElementById('bg-canvas');
  const gameCanvas = document.getElementById('game-canvas');
  if (!gameCanvas) return;

  const background = new CavernBackground(bgCanvas);
  const engine = new Engine(gameCanvas);
  let pulse = 0;

  engine.onUpdate((dt) => {
    pulse += dt * 1.4;
    background.updateAndRender(dt);
  });

  engine.onRender((ctx, width, height) => {
    const cx = width / 2;
    const cy = height / 2;
    const glowRadius = Math.min(width, height) * (0.3 + Math.sin(pulse) * 0.02);

    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, glowRadius);
    grad.addColorStop(0, 'rgba(255, 216, 138, 0.35)');
    grad.addColorStop(0.55, 'rgba(233, 162, 59, 0.16)');
    grad.addColorStop(1, 'rgba(23, 18, 15, 0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  });

  bindMenuControls(engine);
  syncAudioUI();
  showScreen('menu');
  engine.start();

  window.__AMBER_ALEMBIC__ = { engine, background, appState };
}

document.addEventListener('DOMContentLoaded', initApp);
