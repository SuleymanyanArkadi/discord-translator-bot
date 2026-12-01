/**
 * Runs tasks that share a key one after another, so that several flags added
 * quickly to the same message are processed in order instead of racing.
 *
 */
export class KeyedQueue {
  #tails = new Map();

  run(key, task) {
    const prev = this.#tails.get(key) ?? Promise.resolve();
    const result = prev.then(() => task());
    const tail = result.catch(() => {});
    this.#tails.set(key, tail);
    tail.then(() => {
      if (this.#tails.get(key) === tail) this.#tails.delete(key);
    });
    return result;
  }

  get size() {
    return this.#tails.size;
  }
}
