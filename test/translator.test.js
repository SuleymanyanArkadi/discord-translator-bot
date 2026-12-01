import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FAILURE_MESSAGE, TranslationError, createTranslator, translateParts } from '../src/translate/index.js';
import { GoogleProvider } from '../src/translate/google.js';
import { LRUCache } from '../src/translate/lru.js';

const silent = { warn() {}, info() {}, error() {} };

function mockProvider(name, { available = true, supports = () => true, translate } = {}) {
  const p = {
    name,
    calls: 0,
    isAvailable: () => available,
    supports: async (lang) => supports(lang),
    async translate(text, lang) {
      p.calls++;
      if (translate) return translate(text, lang);
      return { text: `${name}:${lang}:${text}`, sourceLang: 'en' };
    },
  };
  return p;
}

const make = (providers) => createTranslator({ providers, cache: new LRUCache(100), logger: silent });

test('uses DeepL when everything works', async () => {
  const deepl = mockProvider('DeepL');
  const google = mockProvider('Google');
  const r = await make([deepl, google]).translate('hello', 'ru');
  assert.deepEqual(r, { text: 'DeepL:ru:hello', sourceLang: 'en', provider: 'DeepL' });
  assert.equal(google.calls, 0);
});

test('falls back to Google if DeepL lacks the language', async () => {
  const deepl = mockProvider('DeepL', { supports: (l) => l !== 'hy' });
  const google = mockProvider('Google');
  const r = await make([deepl, google]).translate('hello', 'hy');
  assert.equal(r.provider, 'Google');
  assert.equal(deepl.calls, 0);
});

test('falls back to Google without a DeepL key', async () => {
  const deepl = mockProvider('DeepL', { available: false });
  const google = mockProvider('Google');
  const r = await make([deepl, google]).translate('hello', 'ru');
  assert.equal(r.provider, 'Google');
});

test('falls back to Google on quota or any DeepL error', async () => {
  const deepl = mockProvider('DeepL', {
    translate: () => {
      throw Object.assign(new Error('Quota exceeded'), { statusCode: 456 });
    },
  });
  const google = mockProvider('Google');
  const r = await make([deepl, google]).translate('hello', 'de');
  assert.equal(r.provider, 'Google');
  assert.equal(deepl.calls, 1);
});

test('falls back if supports() throws', async () => {
  const deepl = mockProvider('DeepL', {
    supports: () => {
      throw new Error('languages endpoint down');
    },
  });
  const google = mockProvider('Google');
  assert.equal((await make([deepl, google]).translate('x', 'ru')).provider, 'Google');
});

test('a readable TranslationError if both fail', async () => {
  const boom = () => {
    throw new Error('boom');
  };
  const t = make([mockProvider('DeepL', { translate: boom }), mockProvider('Google', { translate: boom })]);
  await assert.rejects(t.translate('hello', 'ru'), (err) => {
    assert.ok(err instanceof TranslationError);
    assert.equal(err.message, FAILURE_MESSAGE);
    assert.equal(err.causes.length, 2);
    return true;
  });
});

test('a repeated request comes from the cache', async () => {
  const deepl = mockProvider('DeepL');
  const t = make([deepl]);
  await t.translate('hello', 'ru');
  const r = await t.translate('hello', 'ru');
  assert.equal(deepl.calls, 1);
  assert.equal(r.cached, true);
  await t.translate('hello', 'de'); // other language, other key
  assert.equal(deepl.calls, 2);
});

test('errors are not cached', async () => {
  let fail = true;
  const p = mockProvider('Google', {
    translate: (text, lang) => {
      if (fail) throw new Error('temporary');
      return { text: 'ok', sourceLang: 'en' };
    },
  });
  const t = make([p]);
  await assert.rejects(t.translate('a', 'ru'));
  fail = false;
  assert.equal((await t.translate('a', 'ru')).text, 'ok');
});

test('empty text is not sent to providers', async () => {
  const p = mockProvider('DeepL');
  const r = await make([p]).translate('   ', 'ru');
  assert.equal(p.calls, 0);
  assert.equal(r.provider, null);
});

test('translateParts joins parts and detects same language', async () => {
  const fn = async (text, lang) => ({ text: text.toUpperCase(), sourceLang: 'ru', provider: 'Mock' });
  const r = await translateParts([{ kind: 'content', text: 'привет' }, { kind: 'embedTitle', embedIndex: 0, text: 'мир' }], 'ru', fn);
  assert.deepEqual(r.parts.map((p) => p.text), ['ПРИВЕТ', 'МИР']);
  assert.equal(r.sameLanguage, true);
  assert.equal(r.provider, 'Mock');
  const r2 = await translateParts([{ kind: 'content', text: 'x' }], 'en', fn);
  assert.equal(r2.sameLanguage, false);
});

test('GoogleProvider parses the gtx response and joins chunks', async () => {
  const urls = [];
  const fetchImpl = async (url) => {
    urls.push(String(url));
    const q = new URL(url).searchParams.get('q');
    return {
      ok: true,
      json: async () => [[[`<${q.length}>`, q, null, null]], null, 'iw'],
    };
  };
  const g = new GoogleProvider({ fetchImpl });
  const long = 'Слово. '.repeat(300); // 2100 characters -> several requests
  const r = await g.translate(long, 'en');
  assert.ok(urls.length >= 3);
  assert.ok(urls.every((u) => u.includes('client=gtx') && u.includes('tl=en')));
  assert.equal(r.sourceLang, 'he'); // 'iw' is normalized
});

test('GoogleProvider: an HTTP error becomes an exception', async () => {
  const g = new GoogleProvider({ fetchImpl: async () => ({ ok: false, status: 429 }) });
  await assert.rejects(g.translate('hi', 'ru'), /429/);
});

test('after a 429 the provider is skipped for a while', async () => {
  let now = 0;
  const google = mockProvider('Google', {
    translate: () => {
      throw Object.assign(new Error('Too Many Requests'), { status: 429 });
    },
  });
  const backup = mockProvider('MyMemory');
  const t = createTranslator({ providers: [google, backup], cache: new LRUCache(10), logger: silent, cooldownMs: 1000, now: () => now });
  assert.equal((await t.translate('a', 'ru')).provider, 'MyMemory');
  assert.equal((await t.translate('b', 'ru')).provider, 'MyMemory');
  assert.equal(google.calls, 1); // Google was not called again
  now = 1001;
  await t.translate('c', 'ru');
  assert.equal(google.calls, 2); // cooldown is over
});
