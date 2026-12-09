/**
 * Safe LocalStorage persistence helper with in-memory fallback
 * for environments where LocalStorage is disabled or corrupted.
 */
export class StorageManager {
  /**
   * @param {string} storageKey
   * @param {Storage | null} [backend]
   */
  constructor(storageKey = 'amber_alembic_save_v1', backend = null) {
    this.storageKey = storageKey;
    this._memoryStore = null;
    this._backend = backend !== undefined ? backend : this._detectStorage();
  }

  _detectStorage() {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      const probe = '__amber_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return window.localStorage;
    } catch {
      return null;
    }
  }

  /**
   * Loads parsed JSON state or returns fallback if missing/corrupted.
   * @template T
   * @param {T} fallback
   * @returns {T}
   */
  load(fallback) {
    try {
      const raw = this._backend
        ? this._backend.getItem(this.storageKey)
        : this._memoryStore;
      if (!raw) return structuredClone(fallback);
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return structuredClone(fallback);
      }
      return parsed;
    } catch {
      return structuredClone(fallback);
    }
  }

  /**
   * Serializes and persists state safely.
   * @param {unknown} data
   * @returns {boolean}
   */
  save(data) {
    try {
      const serialized = JSON.stringify(data);
      if (this._backend) {
        this._backend.setItem(this.storageKey, serialized);
      } else {
        this._memoryStore = serialized;
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Clears stored data cleanly.
   */
  clear() {
    try {
      if (this._backend) {
        this._backend.removeItem(this.storageKey);
      }
      this._memoryStore = null;
    } catch {
      this._memoryStore = null;
    }
  }
}
