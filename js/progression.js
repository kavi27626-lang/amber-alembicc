import { StorageManager } from './storage.js';

export const TOTAL_LEVELS = 6;

export function createDefaultSaveData() {
  const levels = {};
  for (let i = 1; i <= TOTAL_LEVELS; i++) {
    levels[i] = {
      unlocked: i === 1,
      completed: false,
      bestScore: 0,
      bestPurity: 0,
      bestTime: null,
      stars: 0,
    };
  }
  return {
    version: 1,
    levels,
    settings: {
      musicEnabled: true,
      sfxEnabled: true,
      volume: 0.7,
    },
  };
}

/**
 * Manages player progression, level unlocks, personal bests, and audio settings.
 */
export class ProgressionManager {
  /**
   * @param {StorageManager} [storage]
   */
  constructor(storage = new StorageManager()) {
    this.storage = storage;
    this.state = this._sanitize(this.storage.load(createDefaultSaveData()));
  }

  _sanitize(raw) {
    const defaults = createDefaultSaveData();
    const safe = createDefaultSaveData();

    if (raw && typeof raw === 'object') {
      if (raw.settings && typeof raw.settings === 'object') {
        safe.settings.musicEnabled = typeof raw.settings.musicEnabled === 'boolean'
          ? raw.settings.musicEnabled
          : defaults.settings.musicEnabled;
        safe.settings.sfxEnabled = typeof raw.settings.sfxEnabled === 'boolean'
          ? raw.settings.sfxEnabled
          : defaults.settings.sfxEnabled;
        const vol = Number(raw.settings.volume);
        safe.settings.volume = Number.isFinite(vol) ? Math.min(1, Math.max(0, vol)) : defaults.settings.volume;
      }

      if (raw.levels && typeof raw.levels === 'object') {
        for (let i = 1; i <= TOTAL_LEVELS; i++) {
          const entry = raw.levels[i] || raw.levels[String(i)];
          if (!entry || typeof entry !== 'object') continue;
          const prevCompleted = i > 1 && safe.levels[i - 1].completed;
          safe.levels[i] = {
            unlocked: i === 1 || Boolean(entry.unlocked) || prevCompleted,
            completed: Boolean(entry.completed),
            bestScore: Math.max(0, Math.round(Number(entry.bestScore) || 0)),
            bestPurity: Math.min(100, Math.max(0, Math.round(Number(entry.bestPurity) || 0))),
            bestTime: typeof entry.bestTime === 'number' && entry.bestTime > 0 ? Number(entry.bestTime) : null,
            stars: Math.min(3, Math.max(0, Math.round(Number(entry.stars) || 0))),
          };
        }
      }
    }

    safe.levels[1].unlocked = true;
    return safe;
  }

  save() {
    return this.storage.save(this.state);
  }

  getLevelRecord(levelId) {
    return this.state.levels[levelId] || null;
  }

  isLevelUnlocked(levelId) {
    return Boolean(this.state.levels[levelId]?.unlocked);
  }

  getHighestUnlockedLevel() {
    let highest = 1;
    for (let i = 1; i <= TOTAL_LEVELS; i++) {
      if (this.state.levels[i].unlocked) highest = i;
    }
    return highest;
  }

  getTotalStars() {
    let stars = 0;
    for (let i = 1; i <= TOTAL_LEVELS; i++) {
      stars += this.state.levels[i].stars;
    }
    return stars;
  }

  getSettings() {
    return { ...this.state.settings };
  }

  updateSettings(partial) {
    this.state.settings = {
      ...this.state.settings,
      ...partial,
    };
    this.state.settings.volume = Math.min(1, Math.max(0, Number(this.state.settings.volume) || 0));
    this.save();
    return this.getSettings();
  }

  /**
   * Records a level completion, updates personal bests, and unlocks the next level.
   * @param {number} levelId
   * @param {{ score: number, purity: number, timeSeconds: number, stars: number }} result
   */
  recordCompletion(levelId, result) {
    const rec = this.state.levels[levelId];
    if (!rec) return null;

    rec.unlocked = true;
    rec.completed = true;
    rec.bestScore = Math.max(rec.bestScore, Math.round(result.score || 0));
    rec.bestPurity = Math.max(rec.bestPurity, Math.round(result.purity || 0));
    rec.stars = Math.max(rec.stars, Math.min(3, Math.max(1, Math.round(result.stars || 1))));

    const timeVal = Number(result.timeSeconds);
    if (Number.isFinite(timeVal) && timeVal > 0) {
      rec.bestTime = rec.bestTime === null ? timeVal : Math.min(rec.bestTime, timeVal);
    }

    if (levelId < TOTAL_LEVELS && this.state.levels[levelId + 1]) {
      this.state.levels[levelId + 1].unlocked = true;
    }

    this.save();
    return { ...rec };
  }

  /**
   * Unlocks all levels (e.g. after completing Level 6 Eternal Alembic).
   */
  unlockAllLevels() {
    for (let i = 1; i <= TOTAL_LEVELS; i++) {
      this.state.levels[i].unlocked = true;
    }
    this.save();
  }

  /**
   * Resets progression while keeping audio settings or restoring defaults cleanly.
   */
  resetProgress() {
    const preservedSettings = { ...this.state.settings };
    this.state = createDefaultSaveData();
    this.state.settings = preservedSettings;
    this.save();
  }
}
