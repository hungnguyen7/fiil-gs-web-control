import {
  ACTIONS, EQ_CUSTOM, EQ_DEFAULT, EQ_MAX, EQ_MIN, KEYS, MATE_READS, PRODUCT_ID, Parser, READS, decode, fullUuid, hex, readRequest, sameEq,
} from './protocol.js?v=11';
import { MateSession } from './session.js?v=11';

const SPP_COMMANDS = 'd52b47bc-2dea-42c4-b26d-20252fceeeb3';
const MATE = { service: fullUuid('fdb3'), tx: fullUuid('ff17'), rx: fullUuid('ff18') };

const ACTION_NAMES = {
  0: 'Không làm gì', 2: 'Trợ lý ảo', 3: 'Bài trước', 4: 'Bài tiếp', 5: 'Âm lượng +', 6: 'Âm lượng −',
  7: 'Phát/Dừng', 8: 'Độ trễ thấp',
};
const GESTURES = { 1: 'Chạm 1 lần', 2: 'Chạm 2 lần', 3: 'Chạm 3 lần', 0: 'Chạm giữ' };

// Modes of the FIIL app for the GS Links. The sound of each is tuned by FIIL inside the earbuds.
const BASICS = { 'Gốc': EQ_DEFAULT, 'Bass': 1, 'Treble': 2 };
const GENRES = {
  'Hoài niệm': 3, Jazz: 4, 'Nhẹ nhàng': 5, 'Rạp phim': 6, Metal: 7, Pop: 8, 'R&B': 9, Dance: 10, Rock: 11, 'Điện tử': 12,
  'Bass mạnh': 13, 'Nhịp điệu': 14,
};

// Curves of this page, not the presets of the FIIL app. For the five bands of the GS Links.
// The contrast comes from cuts as much as boosts: large boosts can distort at high volume.
const CURVES = {
  'Cân bằng': [4, -1, -1, 2, 3],
  'Bass sâu': [6, 1, -4, -3, -1],
  'Giọng hát': [-6, -3, 3, 4, -1],
  'Trong trẻo': [-4, -4, -1, 4, 5],
  'Sôi động': [5, -1, -5, 2, 4],
  'Êm dịu': [3, 2, 0, -5, -6],
};
// From the FIIL app, for the GS Links.
const FREQUENCIES = { 5: ['63 Hz', '250 Hz', '1 kHz', '4 kHz', '8 kHz'] };

const MINE = 'Của tôi';

/** The curve last saved from the sliders, so that trying another one does not lose it. */
function myCurve() {
  try {
    const gains = JSON.parse(localStorage.getItem('my-eq'));
    const valid = gains?.length === 5 && gains.every((g) => Number.isInteger(g) && g >= EQ_MIN && g <= EQ_MAX);
    return valid ? gains : null;
  } catch {
    return null;
  }
}

function presetOf(name) {
  const gains = name === MINE ? myCurve() : CURVES[name];
  return gains && { mode: EQ_CUSTOM, gains: [...gains] };
}

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Bluefy may throw something other than an Error.
const describe = (e) => e?.message || e?.name || String(e);
const percent = (v) => (v == null ? '–' : `${v}%`);
const signed = (v) => (v > 0 ? `+${v}` : `${v}`);

let session = null;
let close = null;
let state = {};
let busy = false;

function log(line) {
  $('log').textContent += `${new Date().toLocaleTimeString('vi-VN')}  ${line}\n`;
  $('log').scrollTop = $('log').scrollHeight;
}

let hideStatus;

/** tone: busy stays until the next message, error stays longer than done. */
function status(text, tone = 'done') {
  $('status').textContent = text;
  $('status').dataset.tone = tone;
  $('status').hidden = false;
  clearTimeout(hideStatus);
  if (tone !== 'busy') hideStatus = setTimeout(() => ($('status').hidden = true), tone === 'error' ? 10000 : 3500);
  log(`== ${text}`);
}

// ---- Transports: each returns { send, close } and gives incoming bytes to onBytes ----

async function openBle(onBytes, onClosed) {
  const device = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: [MATE.service] });
  status(`Đang kết nối ${device.name ?? 'thiết bị không tên'}…`, 'busy');
  const server = await device.gatt.connect();
  try {
    let chars;
    try {
      chars = await (await server.getPrimaryService(MATE.service)).getCharacteristics();
    } catch (e) {
      log(`FDB3: ${describe(e)}`);
      throw new Error('Thiết bị này không có kênh điều khiển FIIL.');
    }
    const tx = chars.find((c) => fullUuid(c.uuid) === MATE.tx);
    const rx = chars.find((c) => fullUuid(c.uuid) === MATE.rx);
    if (!tx || !rx) throw new Error('Thiết bị này không có kênh điều khiển FIIL.');
    rx.addEventListener('characteristicvaluechanged', (e) => {
      const v = e.target.value;
      onBytes(new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
    });
    await rx.startNotifications();
    device.addEventListener?.('gattserverdisconnected', onClosed);
    const method = tx.properties.writeWithoutResponse ? 'writeValueWithoutResponse' : 'writeValueWithResponse';
    return {
      send: (packet) => (tx[method] ? tx[method](packet) : tx.writeValue(packet)),
      close: async () => device.gatt.disconnect(),
    };
  } catch (e) {
    device.gatt.disconnect();
    throw e;
  }
}

async function openSerial(onBytes, onClosed) {
  const port = await navigator.serial.requestPort({
    allowedBluetoothServiceClassIds: [SPP_COMMANDS],
    filters: [{ bluetoothServiceClassId: SPP_COMMANDS }],
  });
  status('Đang kết nối…', 'busy');
  await port.open({ baudRate: 115200 });
  const reader = port.readable.getReader();
  const writer = port.writable.getWriter();
  const reading = (async () => {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return;
      onBytes(value);
    }
  })().catch((e) => log(`Kênh đọc dừng: ${describe(e)}`)).finally(() => onClosed());
  return {
    send: (packet) => writer.write(packet),
    close: async () => {
      await reader.cancel().catch(() => {});
      await reading;
      reader.releaseLock();
      writer.releaseLock();
      await port.close();
    },
  };
}

// ---- Session ----

async function connect(open) {
  state = {};
  ownTab = null;
  render();
  let receive = () => {};
  let ended = false;
  const link = await open(
    (bytes) => {
      log(`<- ${hex(bytes)}`);
      receive(bytes);
    },
    () => {
      ended = true;
      if (close !== shut) return;
      session = close = null;
      status('Đã ngắt kết nối.');
      render();
    },
  );
  const send = (packet) => {
    log(`-> ${hex(packet)}`);
    return link.send(packet);
  };
  async function shut() {
    session = close = null;
    await link.close();
  }
  close = shut;

  try {
    const mate = new MateSession(send, {
      onValue: ({ name, value }) => {
        state[name] = value;
        if (name === 'battery') state.batteryAt = new Date();
        render();
      },
    });
    receive = (bytes) => mate.receive(bytes);
    try {
      await mate.open();
    } catch (e) {
      // Only over classic Bluetooth: the GS Links drops the connection when it gets a frame of the older format.
      if (open === openSerial && !ended) return await readOlderModel(send, (f) => { receive = f; });
      throw e;
    }
    for (const name of Object.keys(MATE_READS).filter((n) => n !== 'unlock')) {
      try {
        await mate.read(name);
      } catch (e) {
        log(`${name}: ${describe(e)}`);
      }
    }
    if (ended) throw new Error('Tai nghe đã ngắt kết nối.');
    session = mate;
    keepOriginal();
    refreshBattery(mate);
    status(`Đã kết nối ${state.product ?? 'tai nghe'}.`);
  } catch (e) {
    await shut().catch(() => {});
    throw e;
  }
  render();
}

/** FIIL GS and other models with the older format: read only, then disconnect. */
async function readOlderModel(send, onReceive) {
  const parser = new Parser();
  const got = new Set();
  onReceive((bytes) => {
    for (const reply of parser.feed(bytes)) {
      const known = decode(reply);
      if (!known) continue;
      got.add(known.name);
      state[known.name] = known.value;
    }
  });
  for (const name of Object.keys(READS)) {
    await send(readRequest(name));
    for (let i = 0; i < 20 && !got.has(name); i++) await sleep(100);
    if (name === 'product' && !got.has(name)) break;
  }
  if (!got.size) throw new Error('Tai nghe không trả lời.');
  await close();
  render();
  status('Mẫu tai này mới chỉ xem được thông tin, chưa điều khiển được.');
}

/** The earbuds do not always report a new level by themselves. */
async function refreshBattery(mate) {
  for (;;) {
    await sleep(60000);
    if (session !== mate) return;
    if (document.hidden) continue;
    await mate.read('battery').catch((e) => log(`battery: ${describe(e)}`));
  }
}

async function change(name, value, text) {
  if (!session || busy) return;
  busy = true;
  render();
  status(`${text}: đang lưu…`, 'busy');
  try {
    await session.change(name, value);
    status(`${text}: đã lưu vào tai nghe`);
  } catch (e) {
    status(`${text}: ${describe(e)}`, 'error');
    shownEq = '';
  } finally {
    busy = false;
    render();
  }
}

// ---- Settings as they were before this page first changed anything ----

const originalKey = () => `original:${state.product}`;

function keepOriginal() {
  const { eq, keys, lowLatency } = state;
  try {
    if (!eq || !keys || lowLatency === undefined || localStorage.getItem(originalKey())) return;
    localStorage.setItem(originalKey(), JSON.stringify({ eq, keys, lowLatency }));
  } catch (e) {
    log(`Không lưu được cài đặt ban đầu: ${describe(e)}`);
  }
}

function original() {
  try {
    return JSON.parse(localStorage.getItem(originalKey()));
  } catch {
    return null;
  }
}

/** The changes that lead back to the original settings. */
function toOriginal() {
  const then = original();
  if (!then || !state.eq || !state.keys) return [];
  const changes = [];
  if (then.lowLatency !== state.lowLatency) changes.push(['lowLatency', then.lowLatency]);
  if (!sameEq(then.eq, state.eq)) changes.push(['eq', then.eq]);
  for (const key of Object.keys(KEYS).map(Number)) {
    if (then.keys[key] !== undefined && then.keys[key] !== state.keys[key]) changes.push(['key', { key, action: then.keys[key] }]);
  }
  return changes;
}

async function restore() {
  if (!session || busy) return;
  busy = true;
  render();
  status('Đang trả lại cài đặt ban đầu…', 'busy');
  let failed = 0;
  for (const [name, value] of toOriginal()) {
    try {
      await session.change(name, value);
    } catch (e) {
      failed++;
      log(`${name}: ${describe(e)}`);
    }
  }
  busy = false;
  render();
  status(failed ? `Còn ${failed} cài đặt chưa trả lại được.` : 'Đã trả lại cài đặt ban đầu.', failed ? 'error' : 'done');
}

// ---- Page ----

let draft = null; // EQ being edited: { mode, gains }
let shownEq = '';
let ownTab = null; // which EQ tab is open; null follows the earbuds

function productName() {
  if (typeof state.product === 'number') return state.product === PRODUCT_ID ? 'FIIL GS' : `Khác (mã ${state.product})`;
  return state.product ?? 'FIIL GS Web Control';
}

function render() {
  for (const k of ['left', 'right', 'box']) {
    const value = state.battery?.[k];
    const cell = $(k).parentElement;
    $(k).textContent = percent(value);
    cell.querySelector('i').style.width = `${value ?? 0}%`;
    cell.classList.toggle('low', value != null && value <= 20);
  }
  $('product').textContent = productName();
  $('subtitle').textContent = state.firmware ? `Firmware ${state.firmware}` : 'Điều khiển tai nghe FIIL GS Links';

  $('welcome').hidden = !!session;
  $('battery').hidden = !state.battery;
  $('battery-at').textContent = state.batteryAt ? `Cập nhật lúc ${state.batteryAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}` : '';
  $('disconnect').hidden = !session;
  $('controls').hidden = !session;
  if (!session) return;
  for (const field of $('controls').querySelectorAll('button, input, select')) field.disabled = busy;

  $('latency-section').hidden = state.lowLatency === undefined;
  $('latency').checked = !!state.lowLatency;
  renderEq();
  renderKeys();
  $('restore').hidden = !toOriginal().length;
}

function renderEq() {
  const eq = state.eq;
  // Bands and curves of other sizes are not known, so they are not offered.
  $('eq-section').hidden = eq?.gains.length !== 5;
  if (eq?.gains.length !== 5) return;
  if (shownEq !== JSON.stringify(eq)) {
    shownEq = JSON.stringify(eq);
    draft = { mode: eq.mode, gains: eq.mode === EQ_CUSTOM ? [...eq.gains] : [0, 0, 0, 0, 0] };
  }
  if (!$('bands').children.length) {
    FREQUENCIES[5].forEach((label, i) => {
      const row = document.createElement('label');
      const input = Object.assign(document.createElement('input'), { type: 'range', min: EQ_MIN, max: EQ_MAX, step: 1 });
      input.addEventListener('input', () => {
        draft.mode = EQ_CUSTOM;
        draft.gains[i] = Number(input.value);
        renderEq();
      });
      row.append(Object.assign(document.createElement('span'), { textContent: label }), input, document.createElement('output'));
      $('bands').append(row);
    });
  }
  [...$('bands').children].forEach((row, i) => {
    row.querySelector('input').value = draft.gains[i];
    row.querySelector('output').textContent = `${signed(draft.gains[i])} dB`;
  });
  drawCurve(draft.gains);
  const own = ownTab ?? eq.mode === EQ_CUSTOM;
  $('tab-fiil').setAttribute('aria-pressed', !own);
  $('tab-own').setAttribute('aria-pressed', own);
  $('fiil-eq').hidden = own;
  $('own-eq').hidden = !own;
  $('own-hint').hidden = draft.mode === EQ_CUSTOM;
  for (const b of $('fiil-eq').querySelectorAll('button')) b.setAttribute('aria-pressed', Number(b.dataset.mode) === eq.mode);
  for (const b of $('curves').children) {
    const preset = presetOf(b.textContent);
    b.hidden = !preset;
    b.setAttribute('aria-pressed', !!preset && sameEq(preset, draft));
  }
  $('eq-actions').hidden = busy || sameEq(draft, eq);
}

/** A smooth line through the bands, drawn in the 320 x 120 box of the graph. */
function drawCurve(gains) {
  const y = (g) => 10 + ((EQ_MAX - g) / (EQ_MAX - EQ_MIN)) * 100;
  const points = gains.map((g, i) => [32 + i * 64, y(g)]);
  let line = `M0 ${points[0][1]} L${points[0]}`;
  for (let i = 1; i < points.length; i++) {
    const [[x0, y0], [x1, y1]] = [points[i - 1], points[i]];
    line += ` C${x0 + 32} ${y0} ${x1 - 32} ${y1} ${x1} ${y1}`;
  }
  line += ` L320 ${points.at(-1)[1]}`;
  $('graph-line').setAttribute('d', line);
  $('graph-fill').setAttribute('d', `${line} L320 ${y(0)} L0 ${y(0)} Z`);
  $('graph-zero').setAttribute('y1', y(0));
  $('graph-zero').setAttribute('y2', y(0));
}

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

function renderKeys() {
  const known = Object.keys(KEYS).filter((k) => state.keys?.[k] !== undefined);
  $('keys-section').hidden = !known.length;
  // Built once, and again only if other earbuds have other keys.
  if ($('keys').dataset.known !== String(known)) {
    $('keys').dataset.known = String(known);
    $('keys').replaceChildren();
    for (const taps of [1, 2, 3, 0]) {
      const keys = known.filter((k) => KEYS[k][1] === taps);
      if (keys.length) $('keys').append(el('div', { className: 'gesture' }, el('h3', { textContent: GESTURES[taps] }), ...keys.map(keyField)));
    }
  }
  for (const select of $('keys').querySelectorAll('select')) {
    const action = state.keys[select.dataset.key];
    if (![...select.options].some((o) => Number(o.value) === action)) select.add(new Option(`Khác (mã ${action})`, action));
    select.value = action;
    select.disabled = busy;
  }
}

function keyField(key) {
  const [side, taps] = KEYS[key];
  const ear = side === 'left' ? 'Tai trái' : 'Tai phải';
  const select = el('select', { ariaLabel: `${GESTURES[taps]}, ${ear.toLowerCase()}` });
  select.dataset.key = key;
  for (const a of ACTIONS) select.add(new Option(ACTION_NAMES[a], a));
  select.addEventListener('change', () => {
    change('key', { key: Number(key), action: Number(select.value) }, `${ear}, ${GESTURES[taps].toLowerCase()}`);
  });
  return el('label', {}, ear, select);
}

for (const name of [...Object.keys(CURVES), MINE]) {
  const button = Object.assign(document.createElement('button'), { type: 'button', textContent: name });
  button.addEventListener('click', () => {
    draft = presetOf(name);
    renderEq();
    if (!sameEq(draft, state.eq)) change('eq', draft, `EQ ${name}`);
  });
  $('curves').append(button);
}

for (const [box, presets] of [['basics', BASICS], ['genres', GENRES]]) {
  for (const [name, mode] of Object.entries(presets)) {
    const button = el('button', { type: 'button', textContent: name });
    button.dataset.mode = mode;
    // Like the FIIL app: only the mode changes, the stored custom curve is sent along as it is.
    button.addEventListener('click', () => {
      if (mode !== state.eq.mode) change('eq', { mode, gains: state.eq.gains }, `EQ ${name}`);
    });
    $(box).append(button);
  }
}

for (const [id, own] of [['tab-fiil', false], ['tab-own', true]]) {
  $(id).addEventListener('click', () => {
    ownTab = own;
    renderEq();
  });
}

$('latency').addEventListener('change', (e) => change('lowLatency', e.target.checked, 'Độ trễ thấp'));
$('eq-save').addEventListener('click', () => {
  try {
    localStorage.setItem('my-eq', JSON.stringify(draft.gains));
  } catch (e) {
    log(`Không lưu được đường cong: ${describe(e)}`);
  }
  change('eq', draft, `EQ ${MINE}`);
});
$('eq-cancel').addEventListener('click', () => {
  shownEq = '';
  renderEq();
});
$('restore').addEventListener('click', restore);
$('disconnect').addEventListener('click', async () => {
  await close?.().catch((e) => log(describe(e)));
  status('Đã ngắt kết nối.');
  render();
});

function connectButton(id, supported, open) {
  $(id).hidden = !supported;
  $(id).addEventListener('click', async () => {
    const buttons = [$('ble'), $('serial')];
    buttons.forEach((b) => (b.disabled = true));
    try {
      await connect(open);
    } catch (e) {
      if (e?.name === 'NotFoundError') status('Chưa chọn thiết bị.');
      else status(`Chưa kết nối được: ${describe(e)}`, 'error');
      render();
    } finally {
      buttons.forEach((b) => (b.disabled = false));
    }
  });
}

const hasBle = 'bluetooth' in navigator;
const hasSerial = 'serial' in navigator;
connectButton('ble', hasBle, openBle);
connectButton('serial', hasSerial, openSerial);
$('unsupported').hidden = hasBle || hasSerial;
log('Bản trang: 11');
log(navigator.userAgent);
render();

$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('log').textContent);
    $('copy').textContent = 'Đã chép';
  } catch {
    getSelection().selectAllChildren($('log'));
    $('copy').textContent = 'Hãy chép phần đã chọn';
  }
  setTimeout(() => ($('copy').textContent = 'Chép nhật ký'), 2000);
});
