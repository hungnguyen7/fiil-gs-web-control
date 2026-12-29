// Message format of the FIIL GS, ported from CallmeLonk/fiil-gs-control (MIT).
// Request: FF 01 00 [len+2] 02 34 [cmd, 2 bytes] [sub] [len] [payload]

export const PRODUCT_ID = 43;

// Older format: only reads are known here.
export const READS = {
  product: [0x0901, 0x83],
  firmware: [0x0901, 0x85],
  battery: [0x0902, 2],
  eq: [0x0902, 3],
};

export function readRequest(name) {
  const read = READS[name];
  if (!read) throw new Error(`Unknown read: ${name}`);
  const [cmd, sub] = read;
  return Uint8Array.of(0xff, 1, 0, 2, 2, 0x34, cmd >> 8, cmd & 255, sub, 0);
}

/** Reassembles replies from chunks that may split or join them. */
export class Parser {
  #buf = [];

  feed(bytes) {
    const buf = this.#buf;
    buf.push(...bytes);
    const out = [];
    let at = 0;
    while (at < buf.length) {
      if (buf[at] !== 0xff || (at + 1 < buf.length && buf[at + 1] !== 1)) {
        at++;
        continue;
      }
      if (buf.length - at < 8) break;
      const n = buf[at + 3];
      if (buf.length - at < 8 + n) break;
      const reply = parse(buf.slice(at, at + 8 + n), n);
      if (reply) out.push(reply);
      at += 8 + n;
    }
    this.#buf = buf.slice(at);
    return out;
  }
}

function parse(f, n) {
  if (!(f[6] & 0x80) || n < 1) return null;
  const cmd = ((f[6] & 0x7f) << 8) | f[7];
  const status = f[8];
  if (n < 3) return { cmd, status, sub: -1, data: [] };
  const len = Math.min(f[10], n - 3);
  return { cmd, status, sub: f[9], data: f.slice(11, 11 + len) };
}

/** Turns a reply into { name, value }, or null when it is an error or not one of READS. */
export function decode({ cmd, status, sub, data }) {
  if (status !== 0 || data.length === 0) return null;
  const name = Object.keys(READS).find((k) => READS[k][0] === cmd && READS[k][1] === sub);
  if (!name) return null;
  if (name === 'battery') {
    if (data.length < 3) return null;
    const [left, right, box] = data.map((v) => (v <= 100 ? v : null));
    return { name, value: { left, right, box } };
  }
  return { name, value: name === 'firmware' ? data.join('.') : data[0] };
}

// "Mate" format, used over BLE by newer models such as the FIIL GS Links.
// Layout and captured frames: FNKG9527/fiil-headphone-protocol, docs/PROTOCOL_PC.md.
// Request: [seq] 27 01 00 [len+2] [cmd] [len] [payload]

// `unlock` opens the session: the earbuds ignore every read until they get it. It changes no setting.
export const MATE_READS = {
  unlock: [0xff, 0x02, 0x34],
  product: [3],
  firmware: [2],
  battery: [1],
  eq: [4],
  keys: [5],
  lowLatency: [8],
};

export function mateRequest(name, seq = 0) {
  const read = MATE_READS[name];
  if (!read) throw new Error(`Unknown read: ${name}`);
  const [cmd, ...payload] = read;
  return Uint8Array.of(seq & 15, 0x27, 1, 0, payload.length + 2, cmd, payload.length, ...payload);
}

/** Same job as Parser, for Mate frames. */
export class MateParser {
  #buf = [];

  feed(bytes) {
    const buf = this.#buf;
    buf.push(...bytes);
    const out = [];
    let at = 0;
    while (buf.length - at >= 5) {
      const [first, cid, type, zero, n] = buf.slice(at, at + 5);
      // Voice assistant frame: 55 AA [00 or 01] [len, 2 bytes, low first] [data] A5 5A. Skipped whole.
      if (first === 0x55 && cid === 0xaa) {
        const size = 7 + zero + (n << 8);
        if (buf.length - at < size) break;
        at += size;
        continue;
      }
      if (type < 1 || type > 3 || zero !== 0) {
        at++;
        continue;
      }
      if (buf.length - at < 5 + n) break;
      // Frames with n < 2 carry no command: an unsupported read (0), or the result of a write (1).
      const len = n < 2 ? n : Math.min(buf[at + 6], n - 2);
      const from = at + (n < 2 ? 5 : 7);
      out.push({ cid, type, cmd: n < 2 ? null : buf[at + 5], data: buf.slice(from, from + len) });
      at += 5 + n;
    }
    this.#buf = buf.slice(at);
    return out;
  }
}

/** Turns a Mate reply (cid 39) or report (cid 40) into { name, value }, or null. */
export function decodeMate({ cid, type, cmd, data }) {
  if (!((cid === 39 && type === 2) || (cid === 40 && type === 3)) || data.length === 0) return null;
  const name = Object.keys(MATE_READS).find((k) => MATE_READS[k][0] === cmd);
  switch (name) {
    case 'unlock':
      return { name, value: true };
    case 'product':
      return { name, value: new TextDecoder().decode(Uint8Array.from(data)) };
    case 'firmware':
      // Lowest part first, as the FIIL app shows it for the GS Links.
      return { name, value: [...data].reverse().join('.') };
    case 'battery': {
      if (data.length < 2) return null;
      const [left, right, box = null] = data.map((v) => (v >= 1 && v <= 100 ? v : null));
      return { name, value: { left, right, box } };
    }
    case 'eq': {
      // [number of bands] [mode] [gain of each band, signed dB]
      const [bands, mode, ...gains] = data;
      if (!bands || gains.length !== bands) return null;
      return { name, value: { mode, gains: gains.map((g) => (g > 127 ? g - 256 : g)) } };
    }
    case 'keys': {
      // Groups of [key] [length, always 1] [action]
      const value = {};
      for (let i = 0; i + 3 <= data.length; i += 3) if (data[i + 1] === 1) value[data[i]] = data[i + 2];
      return { name, value };
    }
    case 'lowLatency':
      return { name, value: data[0] === 1 };
    default:
      return null;
  }
}

// Order from the FIIL app for the GS Links. It does not use keys 9 and 10.
export const KEYS = { 1: ['left', 1], 2: ['right', 1], 3: ['left', 2], 4: ['right', 2], 5: ['left', 3], 6: ['right', 3], 7: ['left', 0], 8: ['right', 0] };
export const ACTIONS = [0, 2, 3, 4, 5, 6, 7, 8];
export const EQ_DEFAULT = 0;
export const EQ_CUSTOM = 15;

/** Outside the custom mode the earbuds report the stored custom curve, which is not what is heard. */
export function sameEq(a, b) {
  return a.mode === b.mode && (a.mode !== EQ_CUSTOM || String(a.gains) === String(b.gains));
}

export const EQ_MIN = -12;
export const EQ_MAX = 8;

// The only changes this page can send. Never add 0x24 here: it resets the earbuds to factory settings.
const MATE_WRITES = {
  lowLatency(on) {
    if (typeof on !== 'boolean') throw new Error('Invalid low latency value');
    return [0x25, 1, 0, 1, on ? 1 : 0];
  },
  eq({ mode, gains }) {
    const valid = Number.isInteger(mode) && mode >= 0 && mode <= 255 && [5, 8, 10].includes(gains.length);
    if (!valid || !gains.every((g) => Number.isInteger(g) && Math.abs(g) <= 12)) throw new Error('Invalid EQ');
    return [0x20, 1, 0, gains.length + 2, gains.length, mode, ...gains.map((g) => g & 255)];
  },
  key({ key, action }) {
    if (!KEYS[key] || !Number.isInteger(action) || action < 0 || action > 255) throw new Error('Invalid key');
    return [0x22, 1, 0, 3, key, 1, action];
  },
};

export function mateWrite(name, value, seq = 0) {
  if (!Object.hasOwn(MATE_WRITES, name)) throw new Error(`Unknown write: ${name}`);
  return Uint8Array.of(seq & 15, ...MATE_WRITES[name](value));
}

/** Browsers name standard UUIDs differently: Bluefy gives FF18, Chrome gives the full lowercase form. */
export function fullUuid(uuid) {
  const id = String(uuid).toLowerCase();
  return /^[0-9a-f]{4}$/.test(id) ? `0000${id}-0000-1000-8000-00805f9b34fb` : id;
}

export function hex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(' ').toUpperCase();
}
