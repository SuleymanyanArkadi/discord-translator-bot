import { normalizeLangCode } from '../languages.js';
import { chunkText } from '../utils.js';

const ENDPOINT = 'https://api.mymemory.translated.net/get';
// A free MyMemory request takes at most 500 bytes of text.
const MAX_BYTES = 480;

/** Splits text into chunks of at most MAX_BYTES in UTF-8. */
export function chunkByBytes(text) {
  return chunkText(text, 400).flatMap((c) => (Buffer.byteLength(c) > MAX_BYTES ? chunkText(c, 120) : [c]));
}

/**
 * MyMemory (api.mymemory.translated.net): no key, 5,000 characters per day,
 * 50,000 with an email (MYMEMORY_EMAIL).
 */
export class MyMemoryProvider {
  name = 'MyMemory';

  constructor({ email = '', fetchImpl = globalThis.fetch, timeoutMs = 10_000 } = {}) {
    this.email = email;
    this.fetch = fetchImpl;
    this.timeoutMs = timeoutMs;
  }

  isAvailable() {
    return typeof this.fetch === 'function';
  }

  async supports(lang) {
    return Boolean(lang);
  }

  async translate(text, lang) {
    let sourceLang = null;
    const parts = [];
    for (const chunk of chunkByBytes(text)) {
      if (!chunk.trim()) {
        parts.push(chunk);
        continue;
      }
      const res = await this.#request(chunk, lang);
      parts.push(res.text);
      sourceLang ??= res.sourceLang;
    }
    return { text: parts.join(''), sourceLang };
  }

  async #request(text, lang) {
    const params = new URLSearchParams({ q: text, langpair: `autodetect|${lang}` });
    if (this.email) params.set('de', this.email);
    const res = await this.fetch(`${ENDPOINT}?${params}`, { signal: AbortSignal.timeout(this.timeoutMs) });
    if (!res.ok) throw Object.assign(new Error(`MyMemory: HTTP ${res.status}`), { status: res.status });
    const data = await res.json();
    const status = Number(data?.responseStatus);
    const details = String(data?.responseDetails ?? '');

    // Source and target languages are the same: nothing to translate.
    if (/two distinct languages/i.test(details)) return { text, sourceLang: normalizeLangCode(lang) };
    if (data?.quotaFinished || status === 429) {
      throw Object.assign(new Error('MyMemory: daily limit reached'), { status: 429 });
    }
    if (status !== 200 || typeof data?.responseData?.translatedText !== 'string') {
      throw new Error(`MyMemory: ${details || `status ${status}`}`);
    }
    return {
      text: data.responseData.translatedText,
      sourceLang: normalizeLangCode(data.responseData.detectedLanguage),
    };
  }
}
