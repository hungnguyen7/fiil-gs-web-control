import test from 'node:test';
import assert from 'node:assert/strict';
import { MateParser, Parser, decode, decodeMate, fullUuid, hex, mateRequest, readRequest } from '../public/protocol.js';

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

// Mate frames recorded from a FIIL Key Max, taken from docs/evidence in fiil-headphone-protocol.
const MATE_NAME = bytes('0A 27 02 00 0E 03 0C 46 49 49 4C 20 4B 65 79 20 4D 61 78');
const MATE_BATTERY = bytes('02 27 02 00 05 01 03 00 50 00');
const mate = (f) => decodeMate(new MateParser().feed(f)[0]);

test('builds Mate requests', () => {
  assert.equal(hex(mateRequest('unlock')), '00 27 01 00 04 FF 02 02 34');
  assert.equal(hex(mateRequest('battery', 2)), '02 27 01 00 02 01 00');
  assert.throws(() => mateRequest('reset'));
});

test('decodes Mate replies', () => {
  assert.deepEqual(mate(bytes('00 27 02 00 03 FF 01 FF')), { name: 'unlock', value: true });
  assert.deepEqual(mate(MATE_NAME), { name: 'product', value: 'FIIL Key Max' });
  assert.deepEqual(mate(MATE_BATTERY).value, { left: null, right: 80, box: null });
  assert.equal(mate(bytes('01 27 02 00 06 02 04 03 00 01 01')).value, '3.0.1.1');
  assert.deepEqual(mate(bytes('07 27 02 00 0E 04 0C 0A 0E 08 06 04 02 00 01 FA FC FE 02')).value, {
    mode: 14,
    gains: [8, 6, 4, 2, 0, 1, -6, -4, -2, 2],
  });
});

test('reassembles Mate frames, with and without a command', () => {
  const all = [0x13, 0xff, ...bytes('08 27 02 00 00'), ...bytes('02 2C 02 00 01 00'), ...MATE_NAME, ...MATE_BATTERY];
  const p = new MateParser();
  const replies = all.flatMap((b) => p.feed([b]));
  assert.equal(replies.length, 4);
  assert.deepEqual(replies[0], { cid: 39, type: 2, cmd: null, data: [] });
  assert.deepEqual(replies[1], { cid: 44, type: 2, cmd: null, data: [0] });
  assert.equal(new MateParser().feed(all).length, 4);
});

// Recorded from a real FIIL GS Links. It sends the voice assistant frame (55 AA ... A5 5A) by itself after unlock.
const LINKS = {
  unlock: '00 27 02 00 03 FF 01 FF',
  voice: '55 AA 00 15 00 02 01 00 4F F0 00 4E 02 0C 3C 00 00 00 00 10 18 09 00 00 DC 08 A5 5A',
  product: '01 27 02 00 0F 03 0D 46 49 49 4C 20 47 53 20 4C 69 6E 6B 73',
  firmware: '02 27 02 00 06 02 04 00 04 03 01',
  battery: '03 27 02 00 05 01 03 64 64 0A',
  eq: '04 27 02 00 09 04 07 05 00 00 00 00 00 00',
};

test('reads a FIIL GS Links session, skipping voice assistant frames', () => {
  const all = Object.values(LINKS).flatMap(bytes);
  const expected = [
    { name: 'unlock', value: true },
    { name: 'product', value: 'FIIL GS Links' },
    { name: 'firmware', value: '0.4.3.1' },
    { name: 'battery', value: { left: 100, right: 100, box: 10 } },
    { name: 'eq', value: { mode: 0, gains: [0, 0, 0, 0, 0] } },
  ];
  const p = new MateParser();
  assert.deepEqual(all.flatMap((b) => p.feed([b])).map(decodeMate), expected);
  assert.deepEqual(new MateParser().feed(all).map(decodeMate), expected);
});

test('reads the battery over BLE, after a voice assistant frame', () => {
  // Recorded from the same earbuds with nRF Connect on an iPhone.
  const voice = bytes('55 AA 01 15 00 02 01 00 4F F0 00 F3 01 0C 3C 00 00 00 00 10 AC 07 00 00 FA 9B A5 5A');
  const replies = new MateParser().feed([...voice, ...bytes('01 27 02 00 05 01 03 64 64 28')]);
  assert.deepEqual(replies.map(decodeMate), [{ name: 'battery', value: { left: 100, right: 100, box: 40 } }]);
});

test('matches short UUIDs from Bluefy with full ones', () => {
  const full = '0000ff18-0000-1000-8000-00805f9b34fb';
  assert.equal(fullUuid('FF18'), full);
  assert.equal(fullUuid(full.toUpperCase()), full);
});
