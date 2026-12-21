# Toshiba CN22 · The Pill by Shelly · V7.10-review

[Suomeksi](README_FI.md) · [Project](PROJECT.md) · [Protocol](PROTOCOL.md) · [Test results](TEST_RESULTS.md) · [Known issues](KNOWN_ISSUES.md)

**Experimental bench build. No verified Toshiba model or approved pinout.** The controller transmits at startup. Selecting a mode can start a confirmed-off unit. With unknown or stale power the request is skipped and power is queried. Wait for fresh state before trying again.

1. Review the [conceptual drawing](docs/wiring-diagram-en.svg) and [wiring precautions](WIRING_FI.md). A qualified technician must confirm isolation, supply capability, converter design and physical pinout. No second USB supply. The assumed converter generates its own 3.3 V reference.
2. Select UART 0, 9600 8E1. With the controller stopped run [installer 1](01_create_components.js), then [installer 2](02_create_components.js). Check [nine components](SETUP.md). Keep installer autostart off.
3. Test [toshiba.js](toshiba.js) on an isolated bench. Wait for readback after each command. A newer request may cancel verification. The controller does not retry SET. MQTT is optional and off by default. Choose a fresh prefix before enabling.
4. Run `node test.cjs` and `node review.cjs`. These simulations do not validate firmware or hardware. E4/E5 labels and D8 Wh are provisional. Power is an interval estimate. A stale numeric value can remain visible.

![Conceptual harness](docs/wiring-diagram-en.png)

[Models](MODELS.md) · [Changes](CHANGELOG.md) · [Licensing status](LICENSE_PROPOSAL.md) · [Historical audit](AUDIT_FI.md)
