# FIIL GS Web Control

[Tiếng Việt](README.md) | **English**

Control your **FIIL GS Links** earbuds right in the browser, even on iPhone. No `fiil+` app, no account.

**Open the page: [fiil.hungnlab.cloud](https://fiil.hungnlab.cloud)**

> [!IMPORTANT]
> **On iPhone, you must install the [Bluefy](https://apps.apple.com/app/id1492822055) app** (free) and open the page inside Bluefy. Safari and Chrome on iPhone don't let web pages use Bluetooth, so they can't connect to the earbuds.

![The connection screen, the FIIL presets and the custom EQ, in Vietnamese](docs/screenshot.png)

> [!NOTE]
> This is a personal project. It is not made, reviewed or supported by FIIL. Use it at your own risk.

## Features

- **Battery:** left, right and case, refreshed every minute.
- **FIIL presets:** the 15 sound modes built into the earbuds, such as Bass, Treble, Jazz, Pop and Rock.
- **Custom EQ:** 5 bands (63 Hz, 250 Hz, 1 kHz, 4 kHz, 8 kHz) with 6 suggested curves. You can save one of your own.
- **Touch controls:** choose what a single, double or triple tap and touch and hold do, for each ear.
- **Low latency:** for games and videos.
- **Restore original settings:** puts EQ, touch controls and low latency back to how they were when you first connected.
- **Two languages:** English and Vietnamese. Switch with VI | EN at the top of the page.

Settings are written to the earbuds, not to your phone.

## Supported devices

| Earbuds | Support |
|---|---|
| **FIIL GS Links** | Full. Tried on real earbuds with firmware 1.3.4.0 |
| FIIL GS and other models with the older protocol | Device information only, over Bluetooth Classic. Not tried on real earbuds |

| Your device | Browser | Status |
|---|---|---|
| **iPhone** | [Bluefy](https://apps.apple.com/app/id1492822055), from the App Store | Tried on real earbuds |
| Computer | Chrome or Edge 117 or later | Not tried on real earbuds |
| Android | Chrome 138 or later | Not tried on real earbuds |

The FIIL presets and the restore button were added or fixed recently and have only been tried on simulated earbuds.

## How to use

1. **iPhone only:** install [Bluefy](https://apps.apple.com/app/id1492822055) from the App Store and allow it to use Bluetooth when asked.
2. Take the earbuds out of the case and close the `fiil+` app if it's open.
3. Open [fiil.hungnlab.cloud](https://fiil.hungnlab.cloud). On iPhone, type this address into Bluefy's address bar.
4. Tap **Connect** and choose **LE-FIIL GS Links**.

### Troubleshooting

- **The earbuds don't show up:** put them in the case and take them out again. Make sure `fiil+` is fully closed on every device.
- **The page says the browser doesn't support Bluetooth:** use a browser from the table above.
- **Still not working:** open **Diagnostics**, tap **Copy log** and [open an issue](https://github.com/hungnguyen7/fiil-gs-web-control/issues/new) with your earbuds model, phone and browser. Read the log before you post it, because issues are public.

## Safety and privacy

- **Checked writes:** for every change, the page reads the old value, writes the new one and reads it back. If the result is wrong, it tries to put the old value back.
- **Limited writes:** the page can only change EQ, touch controls and low latency. It has no firmware update or factory reset.
- **Your data stays with you:** the page talks directly to the earbuds. Your EQ and original settings are kept only in the browser, and are lost if you clear its data.

## For developers

Plain HTML, CSS and JavaScript, with no build step and nothing to install.

```bash
git clone https://github.com/hungnguyen7/fiil-gs-web-control.git
cd fiil-gs-web-control
npm start        # http://localhost:8000, needs Python 3
npm test         # needs Node.js
npm run deploy   # publishes public/ to Cloudflare
```

Web Bluetooth only works over HTTPS or on `localhost`. Before you deploy your own copy, change `name` and `routes` in `wrangler.jsonc` to yours, then run `npx wrangler login`.

| File | Purpose |
|---|---|
| `public/protocol.js` | Builds and decodes packets |
| `public/session.js` | Sends one command at a time, with checked writes |
| `public/app.js` | Bluetooth connection and interface |
| `public/i18n.js` | Every text of the interface, in both languages |
| `test/` | Tests for the protocol, the session and the translations |

The GS Links uses the BLE service `FDB3`: write to `FF17`, receive from `FF18`.

Bug reports, results from other devices and pull requests are welcome. If you add a new write command, please say where it comes from and how it behaved on real earbuds.

## Sources

- [CallmeLonk/fiil-gs-control](https://github.com/CallmeLonk/fiil-gs-control) (MIT): the older protocol and test data
- [FNKG9527/fiil-headphone-protocol](https://github.com/FNKG9527/fiil-headphone-protocol) (CC BY-SA 4.0): BLE channels, packet format and test data for the GS Links
- [FNKG9527/FiilPods](https://github.com/FNKG9527/FiilPods) (GPL-3.0): information about the touch commands
- [starry1N/Controller-based-on-AB_Mate](https://github.com/starry1N/Controller-based-on-AB_Mate): AB Mate documentation on EQ and touch keys
- The `fiil+` app 3.4.36: used to confirm the battery order, touch keys, EQ frequencies and preset numbers

## License

[MIT](LICENSE). "FIIL" and the product names belong to their owners.
