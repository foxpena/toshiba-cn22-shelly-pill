# Open issues · V7.10-review

- No physical verification of connector orientation, isolation, supply budget or converter. The drawings are conceptual.
- HS5 is preserved. Startup checks byte counts but ignores handshake replies. No verified ACK mapping or request identifier. A delayed identical reply can look current.
- One active verification. A newer input may cancel a previous check. Do not send control bursts. An ON already transmitted cannot be undone by cancelling delayed mode. Until a first readback the UI can show an unconfirmed default or request.
- RX timeout is an idle threshold. A false header can delay recovery. Test sustained noise, MCU memory and callback latency on the target.
- D8 values and E4/E5 labels need measurement. number:203 holds the previous estimate even if stale. Use power_status and an independent expiry. Without synchronized local time a day boundary can be missed. Without uptime, wall jumps cannot be independently detected.
- MQTT is optional, QoS 0, non-retained. No offline will from the script, delivery guarantee or automatic Discovery. Use a new prefix when migrating.
- Licensing and source attribution remain open. No model compatibility claims.
