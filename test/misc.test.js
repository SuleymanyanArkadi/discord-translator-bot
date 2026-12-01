import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PendingStore } from '../src/pending.js';
import { KeyedQueue } from '../src/queue.js';
import { RateLimiter } from '../src/ratelimit.js';
import { chunkText, truncate, TRUNCATION_NOTE } from '../src/utils.js';
import { resolveLanguage, searchLanguages, isSameLanguage } from '../src/languages.js';
import { buildReadyMessage, buildTranslationEmbed, composeParts, extractParts } from '../src/ui.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('RateLimiter: 10 per minute per user', () => {
  let now = 0;
  const rl = new RateLimiter({ limit: 10, windowMs: 60_000, now: () => now });
  for (let i = 0; i < 10; i++) assert.ok(rl.hit('u1'));
  assert.equal(rl.hit('u1'), false);
  assert.ok(rl.hit('u2')); // another user is not affected
  now = 60_000;
  assert.ok(rl.hit('u1')); // the window has passed
});

test('KeyedQueue runs same-key tasks in order and survives errors', async () => {
  const q = new KeyedQueue();
  const log = [];
  const task = (name, ms, fail) => async () => {
    log.push(`start ${name}`);
    await sleep(ms);
    log.push(`end ${name}`);
    if (fail) throw new Error(name);
  };
  const results = await Promise.allSettled([
    q.run('k', task('a', 20, true)),
    q.run('k', task('b', 5)),
    q.run('k', task('c', 1)),
  ]);
  assert.deepEqual(log, ['start a', 'end a', 'start b', 'end b', 'start c', 'end c']);
  assert.equal(results[0].status, 'rejected');
  assert.equal(results[2].status, 'fulfilled');
  await sleep(0);
  assert.equal(q.size, 0);
});

test('PendingStore: expiry removes the entry and calls onExpire', async () => {
  const store = new PendingStore();
  const id = store.create({ userId: '1' });
  let expired = null;
  store.attach(id, { message: 'msg', timeoutMs: 10, onExpire: (e) => (expired = e) });
  await sleep(30);
  assert.equal(store.get(id), null);
  assert.equal(expired.message, 'msg');
});

test('PendingStore: take clears the timer', async () => {
  const store = new PendingStore();
  const id = store.create({ userId: '1' });
  let called = false;
  store.attach(id, { timeoutMs: 10, onExpire: () => (called = true) });
  assert.equal(store.take(id).userId, '1');
  await sleep(30);
  assert.equal(called, false);
  assert.equal(store.take(id), null);
});

test('PendingStore: an error in onExpire does not crash the process', async () => {
  const store = new PendingStore();
  const id = store.create({});
  store.attach(id, {
    timeoutMs: 5,
    onExpire: async () => {
      throw new Error('Unknown Message');
    },
  });
  await sleep(20);
  assert.equal(store.size, 0);
});

test('truncate keeps the 4096 limit and adds a note', () => {
  const t = truncate('a'.repeat(5000));
  assert.equal(t.length, 4096);
  assert.ok(t.endsWith(TRUNCATION_NOTE));
  assert.equal(truncate('short'), 'short');
  const emoji = truncate('😀'.repeat(3000)); // surrogate pairs are not split
  assert.ok(emoji.length <= 4096);
  assert.ok(!/[\uD800-\uDBFF]$/.test(emoji.slice(0, -TRUNCATION_NOTE.length)));
});

test('chunkText splits without losing text', () => {
  const text = 'Строка один.\nСтрока два. Ещё предложение! '.repeat(100);
  const chunks = chunkText(text, 300);
  assert.ok(chunks.every((c) => c.length <= 300));
  assert.equal(chunks.join(''), text);
  assert.deepEqual(chunkText('x'.repeat(10), 4), ['xxxx', 'xxxx', 'xx']);
});

test('languages: search and parsing', () => {
  assert.equal(resolveLanguage('ru').code, 'ru');
  assert.equal(resolveLanguage('Русский (ru)').code, 'ru');
  assert.equal(resolveLanguage('german').code, 'de');
  assert.equal(resolveLanguage('Deutsch').code, 'de');
  assert.equal(resolveLanguage('zh-cn').code, 'zh-CN');
  assert.equal(resolveLanguage('klingon'), null);
  assert.equal(searchLanguages('ру')[0].code, 'ru');
  assert.ok(searchLanguages('').length <= 25);
  assert.ok(isSameLanguage('en', 'en-US'));
  assert.ok(isSameLanguage('zh', 'zh-CN'));
  assert.ok(!isSameLanguage('en', 'ru'));
  assert.ok(!isSameLanguage(null, 'ru'));
});

test('UI: button message without a ping', () => {
  const msg = buildReadyMessage('123', '🇷🇺', 'abc');
  assert.equal(msg.content, '<@123>, your translation is ready 🇷🇺');
  assert.deepEqual(msg.allowedMentions, { parse: [], repliedUser: false });
  const button = msg.components[0].toJSON().components[0];
  assert.equal(button.custom_id, 'tr:abc');
  assert.equal(button.label, 'Show translation');
});

test('UI: extracts text from a message and its embeds', () => {
  const parts = extractParts({
    content: 'Hello',
    embeds: [{ title: 'Title', description: 'Desc' }, { title: null, description: '  ' }, { description: 'Only desc' }],
  });
  assert.deepEqual(parts.map((p) => p.kind), ['content', 'embedTitle', 'embedDescription', 'embedDescription']);
  assert.equal(composeParts(parts), 'Hello\n\n**Title**\nDesc\n\nOnly desc');
  assert.deepEqual(extractParts({ content: '', embeds: [] }), []); // image or sticker only
});

test('UI: translation embed and the already-in-this-language note', () => {
  const e = buildTranslationEmbed({
    text: 'x'.repeat(5000), sourceLang: 'en', targetLang: 'ru', provider: 'DeepL', sameLanguage: false,
    url: 'https://discord.com/channels/1/2/3', authorName: 'Bob',
  }).toJSON();
  assert.equal(e.description.length, 4096);
  assert.equal(e.title, '🇬🇧 English → 🇷🇺 Русский');
  assert.match(e.fields[0].value, /discord\.com\/channels/);
  const same = buildTranslationEmbed({ text: 'Привет', sourceLang: 'ru', targetLang: 'ru', provider: 'DeepL', sameLanguage: true }).toJSON();
  assert.match(same.description, /already in/);
});

test('autocomplete: relevance and popularity', () => {
  assert.equal(searchLanguages('')[0].code, 'en');
  assert.equal(searchLanguages('de')[0].code, 'de');
  assert.equal(searchLanguages('arme')[0].code, 'hy');
  assert.equal(searchLanguages('zh').length, 2);
  assert.equal(searchLanguages('qqq').length, 0);
});
