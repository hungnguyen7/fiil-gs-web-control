// Every text a user sees, in each language. Keys ending in Html may hold markup; the others are plain text.
export const MESSAGES = {
  vi: {
    tagline: 'Điều khiển tai nghe FIIL GS Links',
    firmware: 'Firmware {version}',
    language: 'Ngôn ngữ',

    connectTitle: 'Kết nối tai nghe',
    step1: 'Lấy cả hai tai nghe ra khỏi hộp sạc.',
    step2: 'Đóng ứng dụng fiil+ nếu đang mở.',
    step3Html: 'Nhấn kết nối, rồi chọn <strong translate="no">LE-FIIL GS Links</strong>.',
    connect: 'Kết nối',
    connectClassic: 'Kết nối qua Bluetooth Classic',
    disconnect: 'Ngắt kết nối',
    unsupportedHtml: 'Trình duyệt này không hỗ trợ Bluetooth. <strong>Trên iPhone, bạn cần cài ứng dụng <a href="https://apps.apple.com/app/id1492822055" translate="no">Bluefy</a></strong> (miễn phí) và mở trang này trong Bluefy. Trên máy tính, hãy dùng Chrome hoặc Edge.',

    battery: 'Pin',
    left: 'Tai trái',
    right: 'Tai phải',
    case: 'Hộp sạc',
    updatedAt: 'Cập nhật lúc {time}',

    sound: 'Âm thanh',
    soundSource: 'Nguồn EQ',
    fiilPresets: 'Mẫu của FIIL',
    custom: 'Tuỳ chỉnh',
    general: 'Kiểu chung',
    byGenre: 'Theo thể loại',
    customHint: 'Tai nghe đang dùng mẫu của FIIL. Chọn một kiểu hoặc kéo thanh trượt để tuỳ chỉnh.',
    cancel: 'Huỷ',
    saveMine: 'Lưu vào “Của tôi”',
    eqChange: 'EQ {name}',
    eqMine: 'EQ Của tôi',

    'fiil.default': 'Mặc định',
    'fiil.bass': 'Bass',
    'fiil.treble': 'Treble',
    'fiil.nostalgia': 'Hoài niệm',
    'fiil.jazz': 'Jazz',
    'fiil.light': 'Nhẹ nhàng',
    'fiil.theater': 'Rạp phim',
    'fiil.metal': 'Metal',
    'fiil.pop': 'Pop',
    'fiil.rnb': 'R&B',
    'fiil.dance': 'Dance',
    'fiil.rock': 'Rock',
    'fiil.electronic': 'Điện tử',
    'fiil.heavyBass': 'Bass mạnh',
    'fiil.rhythm': 'Nhịp điệu',

    'curve.balanced': 'Cân bằng',
    'curve.deepBass': 'Bass sâu',
    'curve.vocal': 'Giọng hát',
    'curve.clear': 'Trong trẻo',
    'curve.lively': 'Sôi động',
    'curve.relaxed': 'Êm dịu',
    'curve.mine': 'Của tôi',

    touch: 'Điều khiển cảm ứng',
    'gesture.1': 'Chạm một lần',
    'gesture.2': 'Chạm hai lần',
    'gesture.3': 'Chạm ba lần',
    'gesture.0': 'Chạm và giữ',
    'action.0': 'Không dùng',
    'action.2': 'Trợ lý ảo',
    'action.3': 'Bài trước',
    'action.4': 'Bài tiếp theo',
    'action.5': 'Âm lượng +',
    'action.6': 'Âm lượng −',
    'action.7': 'Phát/Dừng',
    'action.8': 'Độ trễ thấp',
    otherAction: 'Khác ({code})',

    lowLatency: 'Độ trễ thấp',
    lowLatencyHint: 'Giảm lệch tiếng khi chơi game và xem video',
    restore: 'Khôi phục cài đặt ban đầu',

    diagnostics: 'Chẩn đoán',
    log: 'Nhật ký',
    copyLog: 'Sao chép nhật ký',
    copied: 'Đã sao chép',
    copySelected: 'Hãy sao chép phần đã chọn',
    footer: 'Dự án độc lập, không liên kết với FIIL. Phiên bản {version}',

    connecting: 'Đang kết nối…',
    connectingTo: 'Đang kết nối với {name}…',
    connected: 'Đã kết nối với {name}',
    disconnected: 'Đã ngắt kết nối',
    noDeviceChosen: 'Bạn chưa chọn thiết bị',
    connectFailed: 'Không thể kết nối. {reason}',
    readOnlyModel: 'Mẫu tai nghe này hiện chỉ hỗ trợ xem thông tin.',
    earbuds: 'tai nghe',
    saving: '{setting}: Đang lưu…',
    saved: '{setting}: Đã lưu',
    notSaved: '{setting}: {reason}',
    restoring: 'Đang khôi phục cài đặt ban đầu…',
    restored: 'Đã khôi phục cài đặt ban đầu',
    restoreFailed: 'Số cài đặt chưa khôi phục được: {count}. Vui lòng thử lại.',

    'error.noChannel': 'Thiết bị này không phải tai nghe FIIL được hỗ trợ.',
    'error.disconnected': 'Tai nghe đã ngắt kết nối.',
    'error.noReply': 'Tai nghe không phản hồi.',
    'error.unsupported': 'Tai nghe không hỗ trợ tính năng này.',
    'error.refused': 'Tai nghe từ chối thay đổi này.',
    'error.noEffect': 'Thay đổi không có hiệu lực. Cài đặt cũ được giữ nguyên.',
    'error.unconfirmed': 'Không thể xác nhận thay đổi. Hãy kết nối lại để kiểm tra.',
  },

  en: {
    tagline: 'Control your FIIL GS Links earbuds',
    firmware: 'Firmware {version}',
    language: 'Language',

    connectTitle: 'Connect your earbuds',
    step1: 'Take both earbuds out of the charging case.',
    step2: 'Close the fiil+ app if it’s open.',
    step3Html: 'Tap connect, then choose <strong translate="no">LE-FIIL GS Links</strong>.',
    connect: 'Connect',
    connectClassic: 'Connect via Bluetooth Classic',
    disconnect: 'Disconnect',
    unsupportedHtml: 'This browser doesn’t support Bluetooth. <strong>On iPhone, you need to install the <a href="https://apps.apple.com/app/id1492822055" translate="no">Bluefy</a> app</strong> (free) and open this page in Bluefy. On a computer, use Chrome or Edge.',

    battery: 'Battery',
    left: 'Left',
    right: 'Right',
    case: 'Case',
    updatedAt: 'Updated at {time}',

    sound: 'Sound',
    soundSource: 'EQ source',
    fiilPresets: 'FIIL presets',
    custom: 'Custom',
    general: 'General',
    byGenre: 'By genre',
    customHint: 'Your earbuds are using a FIIL preset. Choose a style or move a slider to customize.',
    cancel: 'Cancel',
    saveMine: 'Save as “My EQ”',
    eqChange: 'EQ {name}',
    eqMine: 'My EQ',

    'fiil.default': 'Default',
    'fiil.bass': 'Bass',
    'fiil.treble': 'Treble',
    'fiil.nostalgia': 'Nostalgia',
    'fiil.jazz': 'Jazz',
    'fiil.light': 'Light',
    'fiil.theater': 'Theater',
    'fiil.metal': 'Metal',
    'fiil.pop': 'Pop',
    'fiil.rnb': 'R&B',
    'fiil.dance': 'Dance',
    'fiil.rock': 'Rock',
    'fiil.electronic': 'Electronic',
    'fiil.heavyBass': 'Heavy bass',
    'fiil.rhythm': 'Rhythm',

    'curve.balanced': 'Balanced',
    'curve.deepBass': 'Deep bass',
    'curve.vocal': 'Vocal',
    'curve.clear': 'Clear',
    'curve.lively': 'Lively',
    'curve.relaxed': 'Relaxed',
    'curve.mine': 'My EQ',

    touch: 'Touch controls',
    'gesture.1': 'Single tap',
    'gesture.2': 'Double tap',
    'gesture.3': 'Triple tap',
    'gesture.0': 'Touch and hold',
    'action.0': 'None',
    'action.2': 'Assistant',
    'action.3': 'Previous track',
    'action.4': 'Next track',
    'action.5': 'Volume up',
    'action.6': 'Volume down',
    'action.7': 'Play/Pause',
    'action.8': 'Low latency',
    otherAction: 'Other ({code})',

    lowLatency: 'Low latency',
    lowLatencyHint: 'Reduces audio delay in games and videos',
    restore: 'Restore original settings',

    diagnostics: 'Diagnostics',
    log: 'Log',
    copyLog: 'Copy log',
    copied: 'Copied',
    copySelected: 'Copy the selected text',
    footer: 'Independent project, not affiliated with FIIL. Version {version}',

    connecting: 'Connecting…',
    connectingTo: 'Connecting to {name}…',
    connected: 'Connected to {name}',
    disconnected: 'Disconnected',
    noDeviceChosen: 'No device selected',
    connectFailed: 'Couldn’t connect. {reason}',
    readOnlyModel: 'Only device information is available for this model.',
    earbuds: 'your earbuds',
    saving: '{setting}: Saving…',
    saved: '{setting}: Saved',
    notSaved: '{setting}: {reason}',
    restoring: 'Restoring original settings…',
    restored: 'Original settings restored',
    restoreFailed: 'Settings not restored: {count}. Please try again.',

    'error.noChannel': 'This device isn’t a supported FIIL model.',
    'error.disconnected': 'The earbuds disconnected.',
    'error.noReply': 'The earbuds aren’t responding.',
    'error.unsupported': 'The earbuds don’t support this feature.',
    'error.refused': 'The earbuds rejected this change.',
    'error.noEffect': 'The change had no effect. Your previous setting was kept.',
    'error.unconfirmed': 'Couldn’t confirm the change. Reconnect to check.',
  },
};

function firstLanguage() {
  try {
    const saved = localStorage.getItem('lang');
    if (MESSAGES[saved]) return saved;
  } catch {
    // No storage: follow the browser.
  }
  return globalThis.navigator?.language?.toLowerCase().startsWith('vi') ? 'vi' : 'en';
}

let current = firstLanguage();

export const language = () => current;

export function setLanguage(lang) {
  current = lang;
  try {
    localStorage.setItem('lang', lang);
  } catch {
    // Lasts until the page is closed.
  }
}

export const has = (key) => Object.hasOwn(MESSAGES[current], key);

export function t(key, values = {}) {
  return MESSAGES[current][key].replace(/\{(\w+)\}/g, (_, name) => values[name]);
}
