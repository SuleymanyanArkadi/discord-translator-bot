import { randomBytes } from 'node:crypto';
import { log } from './logger.js';

/**
 * Short-lived store of ready translations behind the "Show translation" buttons.
 * Kept in memory only: after a restart the old buttons are reported as expired.
 */
export class PendingStore {
  #entries = new Map();

  /** Stores the data and returns a short id for the button's customId. */
  create(data) {
    let id;
    do id = randomBytes(6).toString('hex');
    while (this.#entries.has(id));
    this.#entries.set(id, { ...data, id, createdAt: Date.now(), timer: null, message: null });
    return id;
  }

  get(id) {
    return this.#entries.get(id) ?? null;
  }

  /**
   * Attaches the sent button message and starts the timer.
   * On expiry the entry is removed and onExpire(entry) is called (errors are caught).
   */
  attach(id, { message, timeoutMs, onExpire }) {
    const entry = this.#entries.get(id);
    if (!entry) return false;
    entry.message = message ?? null;
    clearTimeout(entry.timer);
    entry.timer = setTimeout(async () => {
      if (this.#entries.get(id) !== entry) return;
      this.#entries.delete(id);
      try {
        await onExpire?.(entry);
      } catch (err) {
        log.warn(`Error while expiring translation ${id}:`, err.message);
      }
    }, timeoutMs);
    entry.timer.unref?.();
    return true;
  }

  /** Removes the entry and its timer. Returns the removed entry or null. */
  take(id) {
    const entry = this.#entries.get(id);
    if (!entry) return null;
    clearTimeout(entry.timer);
    this.#entries.delete(id);
    return entry;
  }

  delete(id) {
    return this.take(id) !== null;
  }

  /** Clears all timers and returns all entries (for graceful shutdown). */
  drain() {
    const all = [...this.#entries.values()];
    for (const e of all) clearTimeout(e.timer);
    this.#entries.clear();
    return all;
  }

  get size() {
    return this.#entries.size;
  }
}

export const pending = new PendingStore();
