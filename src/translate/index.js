import { createHash } from 'node:crypto';
import { config } from '../config.js';
import { log } from '../logger.js';
import { isSameLanguage } from '../languages.js';
import { DeepLProvider } from './deepl.js';
import { GoogleProvider } from './google.js';
import { VitaletsProvider } from './vitalets.js';
import { MyMemoryProvider } from './mymemory.js';
import { LRUCache } from './lru.js';
import { TranslationError } from './errors.js';

export { TranslationError };

export const FAILURE_MESSAGE =
  'Translation failed: the translation services are unavailable right now. Please try again later.';

/** "Too many requests" (HTTP 429): leave the provider alone for a while. */
export function isTooManyRequests(err) {
  return err?.status === 429 || err?.statusCode === 429 || /\b429\b|too many requests/i.test(err?.message ?? '');
}

export function cacheKey(text, targetLang) {
  return `${createHash('sha1').update(text).digest('hex')}:${targetLang}`;
}

/**
 * Creates a translator with a provider chain (in priority order) and an LRU cache.
 * Provider: { name, isAvailable(), supports(lang): Promise<bool>, translate(text, lang): Promise<{text, sourceLang}> }
 */
export function createTranslator({
  providers,
  cache = new LRUCache(config.cacheSize),
  logger = log,
  cooldownMs = 10 * 60 * 1000,
  now = Date.now,
}) {
  // After a 429 the provider is skipped for cooldownMs so the IP block is not extended.
  const pausedUntil = new Map();

  async function translate(text, targetLang) {
    const source = String(text ?? '');
    if (!source.trim()) return { text: source, sourceLang: null, provider: null };

    const key = cacheKey(source, targetLang);
    const cached = cache.get(key);
    if (cached) return { ...cached, cached: true };

    const causes = [];
    for (const provider of providers) {
      if (!provider.isAvailable() || now() < (pausedUntil.get(provider) ?? 0)) continue;
      let ok = false;
      try {
        ok = await provider.supports(targetLang);
      } catch (err) {
        logger.warn(`${provider.name}: failed to check language ${targetLang}:`, err.message);
      }
      if (!ok) continue;
      try {
        const res = await provider.translate(source, targetLang);
        const result = { text: res.text, sourceLang: res.sourceLang ?? null, provider: provider.name };
        cache.set(key, result);
        return result;
      } catch (err) {
        causes.push(err);
        if (isTooManyRequests(err)) {
          pausedUntil.set(provider, now() + cooldownMs);
          logger.warn(`${provider.name}: 429, skipping it for ${Math.round(cooldownMs / 60000)} min.`);
        }
        logger.warn(`${provider.name}: translation to ${targetLang} failed, trying the next provider:`, err.message);
      }
    }
    throw new TranslationError(FAILURE_MESSAGE, { causes });
  }

  return { translate, cache, providers };
}

let defaultTranslator = null;

export function getTranslator() {
  defaultTranslator ??= createTranslator({
    // Order is priority: DeepL, Google via @vitalets, the Google gtx endpoint, MyMemory.
    providers: [
      new DeepLProvider({ apiKey: config.deeplApiKey }),
      new VitaletsProvider(),
      new GoogleProvider(),
      new MyMemoryProvider({ email: config.myMemoryEmail }),
    ],
  });
  return defaultTranslator;
}

/** Called at startup: loads and caches the DeepL language list. */
export async function initTranslation() {
  const [deeplProvider] = getTranslator().providers;
  if (!deeplProvider.isAvailable()) {
    log.warn('DEEPL_API_KEY is not set, all translations will use Google Translate');
    return;
  }
  try {
    await deeplProvider.loadLanguages();
  } catch (err) {
    log.warn('DeepL is unavailable at startup, Google Translate will be used:', err.message);
  }
}

/** translate(text, targetLang) -> { text, sourceLang, provider } */
export function translate(text, targetLang) {
  return getTranslator().translate(text, targetLang);
}

/**
 * Translates several parts (message text, embed titles and descriptions).
 * @param {{label?: string, text: string}[]} parts
 */
export async function translateParts(parts, targetLang, translateFn = translate) {
  const results = await Promise.all(parts.map((p) => translateFn(p.text, targetLang)));
  const sourceLang = results.find((r) => r.sourceLang)?.sourceLang ?? null;
  const providers = [...new Set(results.map((r) => r.provider).filter(Boolean))];
  return {
    parts: parts.map((p, i) => ({ ...p, text: results[i].text })),
    sourceLang,
    provider: providers.join(' + ') || null,
    sameLanguage: isSameLanguage(sourceLang, targetLang),
  };
}
