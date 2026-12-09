import { Engine } from './engine.js';
import { CavernBackground } from './background.js';
import { ProgressionManager } from './progression.js';

const progression = new ProgressionManager();

const appState = {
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
  const settings = progression.getSettings();
  const soundIcon = document.getElementById('menu-sound-icon');
  const soundLabel = document.getElementById('menu-sound-label');
  const musicBtn = document.getElementById('btn-toggle-music');
  const sfxBtn = document.getElementById('btn-toggle-sfx');
  const volInput = document.getElementById('input-volume');

  const anyOn = settings.musicEnabled || settings.sfxEnabled;
  if (soundIcon) soundIcon.textContent = anyOn ? '🔊' : '🔇';
  if (soundLabel) soundLabel.textContent = anyOn ? 'Sound On' : 'Muted';
  if (musicBtn) musicBtn.textContent = settings.musicEnabled ? 'On' : 'Off';
  if (sfxBtn) sfxBtn.textContent = settings.sfxEnabled ? 'On' : 'Off';
  if (volInput) volInput.value = String(Math.round(settings.volume * 100));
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
    document.getElementById('reset-confirm-box')?.classList.add('hidden');
    openModal('modal-settings');
  });

  document.getElementById('btn-credits')?.addEventListener('click', () => {
    openModal('modal-credits');
  });

  document.getElementById('btn-back-menu-temp')?.addEventListener('click', () => {
    showScreen('menu');
  });

  document.getElementById('btn-menu-sound')?.addEventListener('click', () => {
    const settings = progression.getSettings();
    const turnOn = !(settings.musicEnabled || settings.sfxEnabled);
    progression.updateSettings({ musicEnabled: turnOn, sfxEnabled: turnOn });
    syncAudioUI();
  });

  document.getElementById('btn-toggle-music')?.addEventListener('click', () => {
    const settings = progression.getSettings();
    progression.updateSettings({ musicEnabled: !settings.musicEnabled });
    syncAudioUI();
  });

  document.getElementById('btn-toggle-sfx')?.addEventListener('click', () => {
    const settings = progression.getSettings();
    progression.updateSettings({ sfxEnabled: !settings.sfxEnabled });
    syncAudioUI();
  });

  document.getElementById('input-volume')?.addEventListener('input', (e) => {
    progression.updateSettings({ volume: Number(e.target.value) / 100 });
  });

  document.getElementById('btn-reset-progress')?.addEventListener('click', () => {
    document.getElementById('reset-confirm-box')?.classList.remove('hidden');
  });

  document.getElementById('btn-cancel-reset')?.addEventListener('click', () => {
    document.getElementById('reset-confirm-box')?.classList.add('hidden');
  });

  document.getElementById('btn-confirm-reset')?.addEventListener('click', () => {
    progression.resetProgress();
    document.getElementById('reset-confirm-box')?.classList.add('hidden');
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

  window.__AMBER_ALEMBIC__ = { engine, background, progression, appState };
}

document.addEventListener('DOMContentLoaded', initApp);
