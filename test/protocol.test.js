import test from 'node:test';
import assert from 'node:assert/strict';
import { Parser, decode, hex, readRequest } from '../protocol.js';

// Frames recorded from real earbuds, taken from ProtoTest in fiil-gs-control.
const bytes = (s) => s.split(' ').map((x) => parseInt(x, 16));
const PRODUCT = bytes('FF 01 00 04 02 34 89 01 00 83 01 2B');
const BATTERY = bytes('FF 01 00 06 02 34 89 02 00 02 03 FF 63 64');
const one = (f) => decode(new Parser().feed(f)[0]);

test('builds read requests', () => {
  assert.equal(hex(readRequest('product')), 'FF 01 00 02 02 34 09 01 83 00');
  assert.throws(() => readRequest('reset'));
});

test('decodes replies', () => {
  assert.deepEqual(one(PRODUCT), { name: 'product', value: 43 });
  assert.deepEqual(one(BATTERY), { name: 'battery', value: { left: null, right: 99, box: 100 } });
  assert.equal(one(bytes('FF 01 00 07 02 34 89 01 00 85 04 00 04 00 02')).value, '0.4.0.2');
  assert.equal(one(bytes('FF 01 00 04 02 34 89 02 00 03 01 07')).value, 7);
});

test('ignores errors and short replies', () => {
  assert.equal(one(bytes('FF 01 00 04 02 34 89 02 01 03 01 07')), null);
  assert.equal(one(bytes('FF 01 00 04 02 34 89 02 00 02 01 63')), null);
});

test('reassembles split and joined frames', () => {
  const all = [0x00, 0x13, 0xff, ...PRODUCT, ...BATTERY];
  const p = new Parser();
  assert.equal(all.flatMap((b) => p.feed([b])).length, 2);
  assert.equal(new Parser().feed(all).length, 2);
});
