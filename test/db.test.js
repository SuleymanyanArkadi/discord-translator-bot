import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// DB_PATH must be set before config.js loads, hence the dynamic import.
const dir = mkdtempSync(path.join(tmpdir(), 'translator-db-'));
process.env.DB_PATH = path.join(dir, 'bot.db');
const { getUserLang, setUserLang, closeDb } = await import('../src/db.js');

test('db: saves and updates the user language', () => {
  try {
    assert.equal(getUserLang('42'), null);
    setUserLang('42', 'ru');
    assert.equal(getUserLang('42'), 'ru');
    setUserLang('42', 'hy');
    assert.equal(getUserLang('42'), 'hy');
    closeDb();
    assert.equal(getUserLang('42'), 'hy'); // data survives reopening
  } finally {
    closeDb();
    rmSync(dir, { recursive: true, force: true });
  }
});
