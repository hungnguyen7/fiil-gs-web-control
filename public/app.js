import {
  MATE_READS, MateParser, PRODUCT_ID, Parser, READS, decode, decodeMate, fullUuid, hex, mateRequest, readRequest,
} from './protocol.js?v=3';

const SPP_COMMANDS = 'd52b47bc-2dea-42c4-b26d-20252fceeeb3';

const GAIA = { Parser, decode, names: Object.keys(READS), request: readRequest, required: 'product' };
const MATE = { Parser: MateParser, decode: decodeMate, names: Object.keys(MATE_READS), request: mateRequest, required: 'unlock' };

// Services where a FIIL command channel may be. Those without a `format` are listed in the log,
// but nothing is sent to them. `tx` and `rx` are set where the right characteristics are known.
const SERVICES = [
  { name: 'FIIL Mate (GS Links)', uuid: fullUuid('fdb3'), format: MATE, tx: fullUuid('ff17'), rx: fullUuid('ff18') },
  { name: 'FIIL F042 (cùng nhóm chip)', uuid: '13fa60a2-429a-4a90-a3e8-d4c2b9a17655', format: GAIA },
  { name: 'FIIL GS commands', uuid: SPP_COMMANDS, format: GAIA },
  { name: 'FIIL GS EQ', uuid: '3e48516c-47c0-4fe5-aa96-e039b51039d9' },
  { name: 'Airoha RACE', uuid: '5052494d-2dab-0341-6972-6f6861424c45' },
  { name: 'Transparent UART', uuid: '49535343-fe7d-4ae5-8fa9-9fafd205e455' },
  { name: 'Battery', uuid: '0000180f-0000-1000-8000-00805f9b34fb' },
  { name: 'Device information', uuid: '0000180a-0000-1000-8000-00805f9b34fb' },
];

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function log(line) {
  $('log').textContent += `${new Date().toLocaleTimeString('vi-VN')}  ${line}\n`;
  $('log').scrollTop = $('log').scrollHeight;
}

function status(text) {
  $('status').textContent = text;
  log(`== ${text}`);
}

// Bluefy may throw something other than an Error.
const describe = (e) => (e?.name ? `${e.name}: ${e.message}` : String(e?.message ?? e));

const percent = (v) => (v == null ? '–' : `${v}%`);

function show({ name, value }) {
  if (name === 'battery') {
    for (const k of ['left', 'right', 'box']) $(k).textContent = percent(value[k]);
  } else if (name === 'product') {
    if (typeof value === 'string') $('product').textContent = value;
    else $('product').textContent = value === PRODUCT_ID ? 'FIIL GS' : `Khác (mã ${value})`;
  } else if (name !== 'unlock') {
    $(name).textContent = value;
  }
}

function clearValues() {
  for (const id of ['left', 'right', 'box', 'product', 'firmware', 'eq']) $(id).textContent = '–';
}

/** Returns a function that takes incoming bytes, and the set of values received so far. */
function receiver(format) {
  const parser = new format.Parser();
  const got = new Set();
  const onBytes = (bytes) => {
    log(`<- ${hex(bytes)}`);
    for (const reply of parser.feed(bytes)) {
      const known = format.decode(reply);
      if (!known) continue;
      got.add(known.name);
      show(known);
    }
  };
  return { onBytes, got };
}

async function readAll(format, send, got) {
  for (const [i, name] of format.names.entries()) {
    const packet = format.request(name, i);
    log(`-> ${name}: ${hex(packet)}`);
    await send(packet);
    for (let t = 0; t < 20 && !got.has(name); t++) await sleep(100);
    if (!got.has(name)) log(`   ${name}: không có trả lời hợp lệ`);
    if (name === format.required && !got.has(name)) return;
  }
}

async function probeBle() {
  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: SERVICES.map((s) => s.uuid),
  });
  status(`Đang kết nối ${device.name ?? 'thiết bị không tên'}…`);
  try {
    const server = await device.gatt.connect();
    let found = 0;
    let answered = false;
    for (const known of SERVICES) {
      let chars;
      try {
        chars = await (await server.getPrimaryService(known.uuid)).getCharacteristics();
      } catch (e) {
        log(`Không có: ${known.name} (${e?.name ?? describe(e)})`);
        continue;
      }
      found++;
      log(`CÓ: ${known.name} ${known.uuid}`);
      for (const c of chars) {
        const p = c.properties;
        const flags = ['read', 'write', 'writeWithoutResponse', 'notify', 'indicate'].filter((k) => p[k]);
        log(`   ${c.uuid} [${flags.join(', ')}]`);
      }
      if (known.format && !answered) answered = await queryBle(known, chars);
    }
    if (answered) status('Thành công: tai nghe trả lời lệnh qua Bluetooth LE.');
    else if (found) status('Có kênh BLE nhưng chưa đọc được dữ liệu. Hãy gửi nhật ký.');
    else status('Không thấy kênh BLE nào đã biết. Hãy gửi nhật ký.');
  } finally {
    device.gatt.disconnect();
  }
}

async function queryBle({ format, tx: txId, rx: rxId }, chars) {
  const tx = chars.find((c) => (txId ? fullUuid(c.uuid) === txId : c.properties.write || c.properties.writeWithoutResponse));
  const rx = chars.find((c) => (rxId ? fullUuid(c.uuid) === rxId : c.properties.notify || c.properties.indicate));
  if (!tx || !rx) {
    log('   Không thấy đủ characteristic ghi và nhận.');
    return false;
  }
  const { onBytes, got } = receiver(format);
  const listener = (e) => {
    const v = e.target.value;
    onBytes(new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
  };
  rx.addEventListener('characteristicvaluechanged', listener);
  try {
    await rx.startNotifications();
    await readAll(
      format,
      (packet) => {
        const method = tx.properties.writeWithoutResponse ? 'writeValueWithoutResponse' : 'writeValueWithResponse';
        return tx[method] ? tx[method](packet) : tx.writeValue(packet);
      },
      got,
    );
  } catch (e) {
    log(`   Lỗi: ${describe(e)}`);
  } finally {
    rx.removeEventListener('characteristicvaluechanged', listener);
  }
  return [...got].some((name) => name !== 'unlock');
}

async function probeSerial() {
  const port = await navigator.serial.requestPort({
    allowedBluetoothServiceClassIds: [SPP_COMMANDS],
    filters: [{ bluetoothServiceClassId: SPP_COMMANDS }],
  });
  status('Đang kết nối…');
  await port.open({ baudRate: 115200 });
  const reader = port.readable.getReader();
  const writer = port.writable.getWriter();
  // Mate first: the FIIL GS Links drops the connection when it gets a frame of the older format.
  let current = receiver(MATE);
  const reading = (async () => {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return;
      current.onBytes(value);
    }
  })().catch((e) => log(`Kênh đọc dừng: ${e.message}`));
  try {
    const send = (packet) => writer.write(packet);
    await readAll(MATE, send, current.got);
    if (!current.got.size) {
      current = receiver(GAIA);
      await readAll(GAIA, send, current.got);
    }
    status(current.got.size ? 'Thành công: tai nghe trả lời qua Bluetooth thường.' : 'Đã kết nối nhưng tai nghe không trả lời.');
  } finally {
    await reader.cancel().catch(() => {});
    await reading;
    reader.releaseLock();
    writer.releaseLock();
    await port.close();
  }
}

function button(id, supported, probe) {
  $(id).hidden = !supported;
  $(id).addEventListener('click', async () => {
    const buttons = [$('ble'), $('serial')];
    buttons.forEach((b) => (b.disabled = true));
    clearValues();
    try {
      await probe();
    } catch (e) {
      status(e?.name === 'NotFoundError' ? 'Chưa chọn thiết bị.' : `Lỗi: ${describe(e)}`);
    } finally {
      buttons.forEach((b) => (b.disabled = false));
    }
  });
}

const hasBle = 'bluetooth' in navigator;
const hasSerial = 'serial' in navigator;
button('ble', hasBle, probeBle);
button('serial', hasSerial, probeSerial);
$('unsupported').hidden = hasBle || hasSerial;
log('Bản trang: 3');
log(navigator.userAgent);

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
