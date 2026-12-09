import { Engine } from './engine.js';
import { CavernBackground } from './background.js';
import { ProgressionManager } from './progression.js';
import { LEVELS } from './levels.js';
import { UIManager } from './ui.js';
import { GameController } from './game.js';
import { InputController } from './input.js';
import { AudioManager } from './audio.js';

const progression = new ProgressionManager();
const audio = new AudioManager(progression);
const ui = new UIManager();
const game = new GameController({ ui, progression, audio });

function renderLevelCards(engine) {
  const grid = document.getElementById('levels-grid');
  const summary = document.getElementById('levels-summary-text');
  if (!grid) return;

  const totalStars = progression.getTotalStars();
  if (summary) {
    summary.textContent = `Stars Earned: ${totalStars} / ${LEVELS.length * 3} • Select any unlocked chamber`;
  }

  grid.innerHTML = '';
  for (const level of LEVELS) {
    const record = progression.getLevelRecord(level.id);
    const unlocked = Boolean(record?.unlocked);
    const completed = Boolean(record?.completed);
    const stars = record?.stars || 0;
    const bestScore = record?.bestScore || 0;

    const card = document.createElement('button');
    card.type = 'button';
    card.className = `level-card ${unlocked ? '' : 'locked'} ${completed ? 'completed' : ''}`.trim();
    card.disabled = !unlocked;
    card.dataset.levelId = String(level.id);

    const starString = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    const statusLabel = !unlocked ? '🔒 Locked' : completed ? '✓ Completed' : 'Available';

    card.innerHTML = `
      <div class="level-card-top">
        <span class="level-badge">Level ${level.id}</span>
        <span class="level-difficulty">${level.difficulty}</span>
      </div>
      <h3 class="level-name">${level.name}</h3>
      <p class="level-theme">${level.theme}</p>
      <div class="level-stats">
        <span class="level-stars" aria-label="${stars} of 3 stars">${starString}</span>
        <span>Best: ${bestScore}</span>
        <span class="level-status-pill ${completed ? 'done' : ''}">${statusLabel}</span>
      </div>
    `;

    card.addEventListener('click', () => {
      if (!unlocked) return;
      startLevel(level.id, engine);
    });

    grid.appendChild(card);
  }
}

function startLevel(levelId, engine) {
  ui.showScreen('game');
  engine.resize();
  game.loadLevel(levelId);
  audio.startAmbience('cavern');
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
  audio.syncSettings();
}

function bindMenuAndHUDControls(engine) {
  document.getElementById('btn-play')?.addEventListener('click', () => {
    startLevel(progression.getHighestUnlockedLevel(), engine);
  });

  document.getElementById('btn-levels')?.addEventListener('click', () => {
    renderLevelCards(engine);
    ui.showScreen('levels');
  });

  document.getElementById('btn-levels-back')?.addEventListener('click', () => {
    ui.showScreen('menu');
  });

  document.getElementById('btn-how-to-play')?.addEventListener('click', () => ui.openModal('modal-how-to-play'));
  document.getElementById('btn-settings')?.addEventListener('click', () => {
    document.getElementById('reset-confirm-box')?.classList.add('hidden');
    ui.openModal('modal-settings');
  });
  document.getElementById('btn-credits')?.addEventListener('click', () => ui.openModal('modal-credits'));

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
    if (!settings.musicEnabled) audio.startAmbience(game.status === 'playing' ? 'cavern' : 'menu');
  });

  document.getElementById('btn-toggle-sfx')?.addEventListener('click', () => {
    const settings = progression.getSettings();
    progression.updateSettings({ sfxEnabled: !settings.sfxEnabled });
    syncAudioUI();
  });

  document.getElementById('input-volume')?.addEventListener('input', (e) => {
    progression.updateSettings({ volume: Number(e.target.value) / 100 });
    audio.syncSettings();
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
    renderLevelCards(engine);
  });

  // Gameplay HUD & overlays
  document.getElementById('btn-hint')?.addEventListener('click', () => game.requestHint());
  document.getElementById('btn-activate-selected')?.addEventListener('click', () => game.activateSelected());
  document.getElementById('btn-fullscreen')?.addEventListener('click', () => {
    const root = document.documentElement;
    if (!document.fullscreenElement && root.requestFullscreen) {
      root.requestFullscreen().catch(() => {});
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });
  document.addEventListener('fullscreenchange', () => setTimeout(() => engine.resize(), 80));
  window.addEventListener('orientationchange', () => setTimeout(() => engine.resize(), 120));
  document.getElementById('btn-pause')?.addEventListener('click', () => game.pause());
  document.getElementById('btn-restart')?.addEventListener('click', () => game.restartLevel());
  document.getElementById('btn-flow-toggle')?.addEventListener('click', () => game.toggleFlow());

  document.getElementById('btn-resume')?.addEventListener('click', () => game.resume());
  document.getElementById('btn-pause-restart')?.addEventListener('click', () => game.restartLevel());
  document.getElementById('btn-pause-how')?.addEventListener('click', () => ui.openModal('modal-how-to-play'));
  document.getElementById('btn-pause-settings')?.addEventListener('click', () => ui.openModal('modal-settings'));
  document.getElementById('btn-pause-menu')?.addEventListener('click', () => {
    game.status = 'idle';
    ui.hideAllOverlays();
    audio.startAmbience('menu');
    ui.showScreen('menu');
  });

  document.getElementById('btn-next-level')?.addEventListener('click', () => {
    const nextId = Math.min(6, (game.level?.id || 1) + 1);
    startLevel(nextId, engine);
  });
  document.getElementById('btn-complete-replay')?.addEventListener('click', () => game.restartLevel());
  document.getElementById('btn-complete-levels')?.addEventListener('click', () => {
    game.status = 'idle';
    ui.hideAllOverlays();
    renderLevelCards(engine);
    ui.showScreen('levels');
  });

  document.getElementById('btn-gameover-retry')?.addEventListener('click', () => game.restartLevel());
  document.getElementById('btn-gameover-levels')?.addEventListener('click', () => {
    game.status = 'idle';
    ui.hideAllOverlays();
    renderLevelCards(engine);
    ui.showScreen('levels');
  });
  document.getElementById('btn-gameover-menu')?.addEventListener('click', () => {
    game.status = 'idle';
    ui.hideAllOverlays();
    audio.startAmbience('menu');
    ui.showScreen('menu');
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.closeModal(btn.getAttribute('data-close-modal'));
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
  const input = new InputController(gameCanvas, game, ui);

  engine.onUpdate((dt) => {
    background.updateAndRender(dt);
    game.update(dt);
  });

  engine.onRender((ctx, width, height, elapsed) => {
    game.render(ctx, width, height, elapsed);
  });

  bindMenuAndHUDControls(engine);
  renderLevelCards(engine);
  syncAudioUI();
  ui.showScreen('menu');
  audio.startAmbience('menu');
  document.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  engine.start();

  window.__AMBER_ALEMBIC__ = { engine, background, progression, ui, game, input, audio };

  if (
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    (location.protocol === 'http:' || location.protocol === 'https:')
  ) {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  }
}

document.addEventListener('DOMContentLoaded', initApp);
