import { MATE_READS, MateParser, decodeMate, mateRequest, mateWrite, sameEq } from './protocol.js?v=15';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** A failure the page can explain: reason names its text in i18n.js. */
export class EarbudsError extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

/** Talks to Mate earbuds over any transport. Requests run one at a time. */
export class MateSession {
  #parser = new MateParser();
  #waiting = null;
  #last = Promise.resolve();
  #seq = 0;

  /**
   * @param send sends bytes to the earbuds
   * @param onValue called with every { name, value } the earbuds give, asked for or not
   */
  constructor(send, { onValue = () => {}, timeout = 2000, settle = 400 } = {}) {
    Object.assign(this, { send, onValue, timeout, settle });
  }

  receive(bytes) {
    for (const frame of this.#parser.feed(bytes)) {
      const known = decodeMate(frame);
      if (known) this.onValue(known);
      if (frame.type === 2 && this.#waiting?.accepts(frame)) this.#waiting.done(frame);
    }
  }

  open() {
    return this.read('unlock');
  }

  read(name) {
    return this.#queue(() => this.#read(name));
  }

  /** Changes one setting, checks that it took effect, and puts the old value back if it did not. */
  change(name, value) {
    return this.#queue(async () => {
      const current = {
        lowLatency: () => this.#read('lowLatency'),
        eq: () => this.#read('eq'),
        key: async () => ({ key: value.key, action: (await this.#read('keys'))[value.key] }),
      }[name];
      if (!current) throw new Error(`Unknown setting: ${name}`);
      const before = await current();
      if (name === 'key' && before.action === undefined) throw new EarbudsError('unsupported');
      if (name === 'eq' && before.gains.length !== value.gains.length) throw new EarbudsError('unsupported');
      const same = name === 'eq' ? sameEq : equal;

      if ((await this.#write(name, value)) === false) throw new EarbudsError('refused');
      if (await this.#becomes(current, (now) => same(now, value))) return;
      await this.#write(name, before);
      if (await this.#becomes(current, (now) => same(now, before))) {
        throw new EarbudsError('noEffect');
      }
      throw new EarbudsError('unconfirmed');
    });
  }

  #queue(task) {
    const result = this.#last.then(task);
    this.#last = result.catch(() => {});
    return result;
  }

  async #read(name) {
    const packet = mateRequest(name, this.#seq++);
    const [cmd] = MATE_READS[name];
    const frame = await this.#ask(packet, (f) => f.cid === 39 && (f.cmd === cmd || f.cmd === null));
    const known = decodeMate(frame);
    if (!known) throw new EarbudsError('unsupported');
    return known.value;
  }

  /** true: accepted, false: refused, null: no answer. */
  async #write(name, value) {
    const packet = mateWrite(name, value, this.#seq++);
    try {
      const { data } = await this.#ask(packet, (f) => f.cid === packet[1]);
      return data[0] === 0;
    } catch {
      return null;
    }
  }

  async #becomes(current, test) {
    for (let i = 0; i < 6; i++) {
      await sleep(this.settle);
      try {
        if (test(await current())) return true;
      } catch {
        // No answer this time: ask again.
      }
    }
    return false;
  }

  #ask(packet, accepts) {
    return new Promise((resolve, reject) => {
      const end = (finish) => (result) => {
        clearTimeout(timer);
        this.#waiting = null;
        finish(result);
      };
      const timer = setTimeout(() => end(reject)(new EarbudsError('noReply')), this.timeout);
      this.#waiting = { accepts, done: end(resolve) };
      Promise.resolve(this.send(packet)).catch(end(reject));
    });
  }
}
