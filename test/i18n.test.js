import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MESSAGES, setLanguage, t } from '../public/i18n.js';

const read = (name) => readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8');
const slots = (text) => (text.match(/\{\w+\}/g) ?? []).sort();

test('has the same texts and values in both languages', () => {
  assert.deepEqual(Object.keys(MESSAGES.en), Object.keys(MESSAGES.vi));
  for (const key of Object.keys(MESSAGES.vi)) {
    assert.ok(MESSAGES.vi[key].trim() && MESSAGES.en[key].trim(), key);
    assert.deepEqual(slots(MESSAGES.en[key]), slots(MESSAGES.vi[key]), key);
  }
});

test('has every text the page asks for', () => {
  const used = [
    ...[...read('index.html').matchAll(/data-i18n(?:-html|-label)?="([^"]+)"/g)].map((m) => m[1]),
    ...[...read('app.js').matchAll(/\bt\('([^']+)'/g)].map((m) => m[1]),
    ...[...(read('app.js') + read('session.js')).matchAll(/EarbudsError\('(\w+)'\)/g)].map((m) => `error.${m[1]}`),
  ];
  assert.ok(used.length > 50);
  for (const key of used) assert.ok(Object.hasOwn(MESSAGES.vi, key), key);
});

test('keeps texts out of the page itself', () => {
  for (const name of ['index.html', 'app.js', 'session.js', 'protocol.js']) assert.doesNotMatch(read(name), /[À-ỹ]/, name);
});

// Bluefy can keep an old file for hours. A new address for each version stops it from mixing old and new files.
test('asks for every file by the current version', () => {
  const [, version] = read('app.js').match(/const VERSION = (\d+);/);
  const files = [
    ...[...read('index.html').matchAll(/(?:src|href)="([\w.]+\.(?:js|css|svg)[^"]*)"/g)].map((m) => m[1]),
    ...['app.js', 'session.js', 'protocol.js', 'i18n.js'].flatMap((name) => [...read(name).matchAll(/from '\.\/([^']+)'/g)].map((m) => m[1])),
  ];
  assert.ok(files.length >= 7);
  for (const file of files) assert.ok(file.endsWith(`?v=${version}`), file);
});

test('fills in values', () => {
  setLanguage('en');
  assert.equal(t('connected', { name: 'GS $& Links' }), 'Connected to GS $& Links');
  setLanguage('vi');
  assert.equal(t('connected', { name: 'GS Links' }), 'Đã kết nối với GS Links');
});
