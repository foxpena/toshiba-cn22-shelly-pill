# Changes

## V7.10-review

- Validate UART frames before consuming them. Limit buffering to 263 bytes and recover after idle time.
- Use D8 interval estimates with freshness, reset and time guards. Do not infer zero from an unchanged counter.
- Confirm power, fan, target and mode via GET. Expire and supersede requests, guard unknown power and check handshake sends. Original wire bytes and relative timings are preserved.
- MQTT remains opt-in. Use a new prefix to avoid stale retained values. New samples use retain=false. Added power_status.
- Align HV1/LV1 and HV2/LV2 documentation with the existing conceptual drawings. Added shared project notes and offline tests.

## V7.9-review · public preview

- Based on the supplied working V7.9 core. Optional MQTT defaults to off. No site automation or HTTP endpoints.
- Added two manual component installers. The power label marks an estimate.

- Replaced installation-specific MQTT prefix and log text. Added UART handle guard.
- Logged byte 14 without interpreting the checksum as acceptance. Excluded 69-byte D8 from aggregation.
- Renamed power_w to power_estimate_w and removed the unverified load scaling. Update dashboards accordingly.
- Left handshake bytes, SET/GET encoding and scheduling unchanged. No COP.

## V7.9

Added 24-byte E4/E5 readback alongside 22-byte broadcasts.

## V7.8

Comparison baseline with UART stream splitting, control, MQTT and D8 estimates.
