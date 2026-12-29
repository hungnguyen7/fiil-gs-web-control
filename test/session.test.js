import test from 'node:test';
import assert from 'node:assert/strict';
import { mateWrite, hex } from '../public/protocol.js';
import { MateSession } from '../public/session.js';

/** Earbuds that answer like a GS Links. `mode`: ok, refuse, ignore (accepts but changes nothing), silent, wrong. */
class Earbuds {
  mode = 'ok';
  latency = 0;
  eq = [5, 0, 0, 0, 0, 0, 0];
  keys = [1, 1, 7, 2, 1, 7, 3, 1, 2, 4, 1, 4];
  writes = [];

  attach(session) {
    this.reply = (...frame) => queueMicrotask(() => session.receive(frame));
  }

  receive([seq, cid, , , n, ...rest]) {
    if (cid === 0x27) {
      const data = { 0xff: [0xff], 4: this.eq, 5: this.keys, 8: [this.latency] }[rest[0]];
      if (!data) return this.reply(seq, 0x27, 2, 0, 0);
      return this.reply(seq, 0x27, 2, 0, data.length + 2, rest[0], data.length, ...data);
    }
    this.writes.push(cid);
    if (this.mode === 'silent') return;
    const no = this.mode === 'refuse' ? 1 : 0;
    if (cid === 0x22) this.reply(seq, cid, 2, 0, 3, rest[0], 1, no);
    else this.reply(seq, cid, 2, 0, 1, no);
    if (no || this.mode === 'ignore') return;
    if (cid === 0x25) this.latency = rest[0];
    // As recorded from a GS Links: outside the custom mode only the mode changes, the custom curve stays stored.
    if (cid === 0x20) this.eq = rest[1] === 15 ? rest.slice(0, n) : [rest[0], rest[1], ...this.eq.slice(2)];
    if (cid === 0x22) this.keys[this.keys.findIndex((k, i) => i % 3 === 0 && k === rest[0]) + 2] = rest[2];
    if (this.mode === 'wrong') {
      this.eq = [5, 15, 1, 1, 1, 1, 1];
      this.mode = 'ok';
    }
  }
}

function connect(mode = 'ok') {
  const buds = new Earbuds();
  buds.mode = mode;
  const values = [];
  const session = new MateSession((p) => buds.receive([...p]), { onValue: (v) => values.push(v), timeout: 20, settle: 1 });
  buds.attach(session);
  return { buds, session, values };
}

const BASS = { mode: 15, gains: [6, 4, 0, -2, -8] };

test('builds writes, and only the known ones', () => {
  assert.equal(hex(mateWrite('lowLatency', true, 12)), '0C 25 01 00 01 01');
  assert.equal(hex(mateWrite('eq', BASS)), '00 20 01 00 07 05 0F 06 04 00 FE F8');
  assert.equal(hex(mateWrite('key', { key: 3, action: 4 })), '00 22 01 00 03 03 01 04');
  assert.throws(() => mateWrite('reset'));
  assert.throws(() => mateWrite('constructor'));
  assert.throws(() => mateWrite('eq', { mode: 15, gains: [40, 0, 0, 0, 0] }));
  assert.throws(() => mateWrite('key', { key: 11, action: 4 }));
});

test('changes settings and reads them back', async () => {
  const { buds, session } = connect();
  await session.open();
  await session.change('lowLatency', true);
  await session.change('eq', BASS);
  await session.change('key', { key: 3, action: 4 });
  assert.equal(await session.read('lowLatency'), true);
  assert.deepEqual(await session.read('eq'), BASS);
  assert.deepEqual(await session.read('keys'), { 1: 7, 2: 7, 3: 4, 4: 4 });
  assert.deepEqual(buds.writes, [0x25, 0x20, 0x22]);
});

test('reports a refused change and does not write again', async () => {
  const { buds, session } = connect('refuse');
  await assert.rejects(session.change('lowLatency', true), { reason: 'refused' });
  assert.deepEqual(buds.writes, [0x25]);
});

test('notices a change that is accepted but has no effect', async () => {
  const { session } = connect('ignore');
  await assert.rejects(session.change('eq', BASS), { reason: 'noEffect' });
});

test('puts the old value back when the result is wrong', async () => {
  const { buds, session } = connect('wrong');
  await assert.rejects(session.change('eq', BASS), { reason: 'noEffect' });
  assert.equal(buds.eq[1], 0);
});

test('picks a FIIL preset by its mode', async () => {
  const { buds, session } = connect();
  await session.change('eq', BASS);
  await session.change('eq', { mode: 11, gains: BASS.gains });
  assert.equal((await session.read('eq')).mode, 11);
  buds.mode = 'ignore';
  await assert.rejects(session.change('eq', { mode: 4, gains: BASS.gains }), { reason: 'noEffect' });
  assert.equal((await session.read('eq')).mode, 11);
});

test('goes back to the default EQ although the custom curve stays stored', async () => {
  const { buds, session } = connect();
  await session.change('eq', BASS);
  await session.change('eq', { mode: 0, gains: [0, 0, 0, 0, 0] });
  assert.deepEqual(buds.eq, [5, 0, 6, 4, 0, -2 & 255, -8 & 255]);
  await session.change('eq', BASS);
  assert.deepEqual(await session.read('eq'), BASS);
});

test('refuses keys and band counts the earbuds do not have', async () => {
  const { buds, session } = connect();
  await assert.rejects(session.change('key', { key: 8, action: 4 }), { reason: 'unsupported' });
  await assert.rejects(session.change('eq', { mode: 15, gains: Array(10).fill(0) }), { reason: 'unsupported' });
  assert.deepEqual(buds.writes, []);
});

test('runs requests one at a time, and goes on after a failure', async () => {
  const { session } = connect();
  const results = await Promise.allSettled([session.read('battery'), session.change('lowLatency', true), session.read('lowLatency')]);
  assert.deepEqual(results.map((r) => r.status), ['rejected', 'fulfilled', 'fulfilled']);
  assert.equal(results[2].value, true);
});

test('passes on reports the earbuds send by themselves', () => {
  const { session, values } = connect();
  session.receive([0x0b, 0x28, 3, 0, 3, 8, 1, 1]);
  assert.deepEqual(values, [{ name: 'lowLatency', value: true }]);
});
