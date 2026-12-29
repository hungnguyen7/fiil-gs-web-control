import { PRODUCT_ID, Parser, READS, decode, hex, readRequest } from './protocol.js';

const SPP_COMMANDS = 'd52b47bc-2dea-42c4-b26d-20252fceeeb3';

// Services where a FIIL command channel may be. `query` is false where the frame format is a different one:
// those are listed in the log, but nothing is sent to them.
const SERVICES = [
  { name: 'FIIL F042 (cùng nhóm chip)', uuid: '13fa60a2-429a-4a90-a3e8-d4c2b9a17655', query: true },
  { name: 'FIIL GS commands', uuid: SPP_COMMANDS, query: true },
  { name: 'FIIL GS EQ', uuid: '3e48516c-47c0-4fe5-aa96-e039b51039d9', query: false },
  { name: 'Airoha RACE', uuid: '5052494d-2dab-0341-6972-6f6861424c45', query: false },
  { name: 'FIIL Mate', uuid: '0000fdb3-0000-1000-8000-00805f9b34fb', query: false },
  { name: 'Transparent UART', uuid: '49535343-fe7d-4ae5-8fa9-9fafd205e455', query: false },
  { name: 'Battery', uuid: '0000180f-0000-1000-8000-00805f9b34fb', query: false },
  { name: 'Device information', uuid: '0000180a-0000-1000-8000-00805f9b34fb', query: false },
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

const percent = (v) => (v == null ? '–' : `${v}%`);

function show({ name, value }) {
  if (name === 'battery') {
    for (const k of ['left', 'right', 'box']) $(k).textContent = percent(value[k]);
  } else if (name === 'product') {
    $('product').textContent = value === PRODUCT_ID ? 'FIIL GS' : `Khác (mã ${value})`;
  } else {
    $(name).textContent = value;
  }
}

function clearValues() {
  for (const id of ['left', 'right', 'box', 'product', 'firmware', 'eq']) $(id).textContent = '–';
}

/** Returns a function that takes incoming bytes, and the set of values received so far. */
function receiver() {
  const parser = new Parser();
  const got = new Set();
  const onBytes = (bytes) => {
    log(`<- ${hex(bytes)}`);
    for (const reply of parser.feed(bytes)) {
      const known = decode(reply);
      if (!known) continue;
      got.add(known.name);
      show(known);
    }
  };
  return { onBytes, got };
}

async function readAll(send, got) {
  for (const name of Object.keys(READS)) {
    const packet = readRequest(name);
    log(`-> ${name}: ${hex(packet)}`);
    await send(packet);
    for (let i = 0; i < 20 && !got.has(name); i++) await sleep(100);
    if (!got.has(name)) log(`   ${name}: không có trả lời hợp lệ`);
    if (name === 'product' && !got.has(name)) return;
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
        log(`Không có: ${known.name} (${e.name})`);
        continue;
      }
      found++;
      log(`CÓ: ${known.name} ${known.uuid}`);
      for (const c of chars) {
        const p = c.properties;
        const flags = ['read', 'write', 'writeWithoutResponse', 'notify', 'indicate'].filter((k) => p[k]);
        log(`   ${c.uuid} [${flags.join(', ')}]`);
      }
      if (known.query && !answered) answered = await queryBle(chars);
    }
    if (answered) status('Thành công: tai nghe trả lời lệnh qua Bluetooth LE.');
    else if (found) status('Có kênh BLE nhưng chưa đọc được dữ liệu. Hãy gửi nhật ký.');
    else status('Không thấy kênh BLE nào đã biết. Hãy gửi nhật ký.');
  } finally {
    device.gatt.disconnect();
  }
}

async function queryBle(chars) {
  const tx = chars.find((c) => c.properties.write || c.properties.writeWithoutResponse);
  const rx = chars.find((c) => c.properties.notify || c.properties.indicate);
  if (!tx || !rx) return false;
  const { onBytes, got } = receiver();
  const listener = (e) => {
    const v = e.target.value;
    onBytes(new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
  };
  rx.addEventListener('characteristicvaluechanged', listener);
  try {
    await rx.startNotifications();
    await readAll(
      (packet) => (tx.properties.write ? tx.writeValueWithResponse(packet) : tx.writeValueWithoutResponse(packet)),
      got,
    );
  } catch (e) {
    log(`   Lỗi: ${e.name}: ${e.message}`);
  } finally {
    rx.removeEventListener('characteristicvaluechanged', listener);
  }
  return got.size > 0;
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
  const { onBytes, got } = receiver();
  const reading = (async () => {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return;
      onBytes(value);
    }
  })().catch((e) => log(`Kênh đọc dừng: ${e.message}`));
  try {
    await readAll((packet) => writer.write(packet), got);
    status(got.size ? 'Thành công: tai nghe trả lời qua Bluetooth thường.' : 'Đã kết nối nhưng tai nghe không trả lời.');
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
      status(e.name === 'NotFoundError' ? 'Chưa chọn thiết bị.' : `Lỗi: ${e.name}: ${e.message}`);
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
