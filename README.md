# Toshiba CN22 · The Pill by Shelly

**Engineering review only. No verified model or approved wiring diagram.** Do not connect equipment using the original drawing. The script transmits during startup. Changing mode can start the unit even when its state is unknown.

[Suomeksi](README_FI.md) · [Audit in Finnish](AUDIT_FI.md) · [Changes](CHANGELOG.md) · [Open issues](KNOWN_ISSUES.md) · [Model evidence](MODELS.md) · [Licensing](LICENSE_PROPOSAL.md)

This V7.9 review build uses UART 0 at 9600 8E1. Virtual components control power, target, mode and fan. MQTT publishes telemetry only. E4/E5 field names and D8 energy units are provisional. Power is estimated over a sample interval. No COP calculation is included.

1. Review [signal routing](WIRING_FI.md) with a qualified technician. Confirm isolation, connector orientation, voltage references and serial mode before testing. IO1 sends to AC RX. IO2 receives from AC TX.
2. On an isolated bench, run [setup 1](01_create_components.js), then [setup 2](02_create_components.js). Check all nine [components](SETUP.md). MQTT is off by default. Keep automatic startup off.
3. Load [toshiba.js](toshiba.js) into Shelly Scripts. Capture startup and readbacks before checking one control at a time. Stop if state diverges. Verify MQTT freshness independently.
4. Record exact indoor/outdoor models and firmware. Run the offline regression checks with Node.js using `node test.cjs`. They do not operate hardware.

For Shelly support: please confirm UART pin voltage limits, the accessory supply rating, firmware requirements, binary receive semantics and available script memory. No permission to redistribute is implied.
