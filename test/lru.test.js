import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LRUCache } from '../src/translate/lru.js';
import { cacheKey } from '../src/translate/index.js';

test('LRU evicts the least recently used item', () => {
  const c = new LRUCache(2);
  c.set('a', 1).set('b', 2);
  assert.equal(c.get('a'), 1); // a is now fresh
  c.set('c', 3); // b is evicted
  assert.equal(c.has('b'), false);
  assert.equal(c.get('a'), 1);
  assert.equal(c.get('c'), 3);
  assert.equal(c.size, 2);
});

test('LRU: overwriting a key updates value and position', () => {
  const c = new LRUCache(2);
  c.set('a', 1).set('b', 2).set('a', 10).set('c', 3);
  assert.equal(c.get('a'), 10);
  assert.equal(c.has('b'), false);
});

test('LRU: get of a missing key -> undefined', () => {
  assert.equal(new LRUCache(1).get('nope'), undefined);
});

test('LRU: invalid size', () => {
  assert.throws(() => new LRUCache(0), RangeError);
});

test('cache key: text hash + language', () => {
  assert.equal(cacheKey('hi', 'ru'), cacheKey('hi', 'ru'));
  assert.notEqual(cacheKey('hi', 'ru'), cacheKey('hi', 'de'));
  assert.notEqual(cacheKey('hi', 'ru'), cacheKey('hi!', 'ru'));
  assert.match(cacheKey('hi', 'ru'), /^[0-9a-f]{40}:ru$/);
});
