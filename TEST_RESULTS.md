# V7.10-review · 2026-12-21

## Reproduction

Run from the repository root with Node.js. No package installation, network, broker or hardware is needed.

```sh
node test.cjs
node review.cjs
```

| Check | Result | Scope |
|---|---|---|
| Original test.cjs at e0c78fe and after changes | PASS | framing, E4/E5, D8 overlap, installer IDs, skip/error paths |
| RX | PASS | noise, fragmented header, short and long corrupt lengths, timeout rescan, consecutive frames, bounded buffering |
| D8 | PASS | final LE pair, repeated values, accumulated delta, minimum window, gap, stale, counter reset, midnight and clock jumps |
| Controls | PASS | short writes, send exception, four readbacks, mismatch, late response, cancellation, OFF priority, mode replacement, stale state, VC echo |
| Wire compatibility | PASS | eight literal packets, delay sequence, GET/SET bytes, checksum exception and short handshake write |
| MQTT mock | PASS | initial connection, disconnect/reconnect, no replay, retain false, missing API and publish failure |
| Hardware and real broker | NOT RUN | no physical result inferred from simulation |

## Official Shelly documentation review

- [UART](https://shelly-api-docs.shelly.cloud/gen2/Scripts/APIs/UART/) documents a nullable UART handle, baud/format, string reception and byte count from send. [Language reference](https://shelly-api-docs.shelly.cloud/gen2/Scripts/LanguageReference/) describes byte strings, no hoisting, no async/Promises or ES6 classes, and a five-timer limit. Test numeric data.at(i) and String.fromCharCode round trips for 00, 7F, 80 and FF. Node uses a byte adapter and cannot establish those semantics.
- [Virtual](https://shelly-api-docs.shelly.cloud/gen2/Scripts/APIs/Virtual/) and [Virtual.Add](https://shelly-api-docs.shelly.cloud/gen2/DynamicComponents/Virtual/) cover handles, getValue/setValue, change events and creation. Verify source and callback ordering on the installed firmware.
- [MQTT](https://shelly-api-docs.shelly.cloud/gen2/Scripts/APIs/MQTT/) provides connection handlers, isConnected and publish. No subscriptions. [Timer](https://shelly-api-docs.shelly.cloud/gen2/Scripts/APIs/Timer/) use is one repeating maintenance timer plus one chained one-shot for startup or polling. Installers run separately.
- [Shelly Core](https://shelly-api-docs.shelly.cloud/gen2/Scripts/APIs/Shelly/) provides uptime and script ID. [Sys](https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Sys/) exposes local time if synchronized. [Script.GetStatus](https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Script/) reports mem_used, mem_peak and shared mem_free. The 263-byte bound limits array entries, not JS heap bytes.

## Bench acceptance checklist

1. Use an isolated test setup. Record firmware, model, converter and verified pin orientation. Confirm byte handling, timers, event source, upload size and cold start. Capture all eight packets and responses. Do not change HS5 based on its checksum alone.
2. Run each installer twice on the bench. Confirm nine IDs, unchanged existing settings and no UART traffic. Check both E4/E5 layouts and real D8 intervals.
3. Exercise each control in isolation and with remote changes. Verify command, readback and pump state. Test loss of replies, mode followed by OFF, repeated modes and startup with unknown power. Require no spurious SET from feedback.
4. Compare interval estimates to an independent meter including equal readings, reset, midnight and clock synchronization. Check local stale display limitations.
5. Interrupt the broker, restart HA and verify expiry and fresh recovery. Track memory, callback latency, UART errors and restarts over 24–72 h. Record results with anonymized traces.
