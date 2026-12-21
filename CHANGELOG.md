# Changes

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
