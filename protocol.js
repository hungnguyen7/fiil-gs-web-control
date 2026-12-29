// Message format of the FIIL GS, ported from CallmeLonk/fiil-gs-control (MIT).
// Request: FF 01 00 [len+2] 02 34 [cmd, 2 bytes] [sub] [len] [payload]

export const PRODUCT_ID = 43;

// Only reads are listed here. This page must never send a command that changes the earbuds.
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

export function hex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(' ').toUpperCase();
}
