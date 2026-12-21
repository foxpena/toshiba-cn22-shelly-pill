# Protocol evidence · V7.10-review

## Confirmed in code and simulated fixtures

These are implementation invariants, not a Toshiba specification or device certification. Indices start at zero. Commands and wire values below are hexadecimal.

- UART 0, 9600 8E1. Outbound GET is 14 bytes and SET 15. Index 12 is the command. SET value is index 13. Length equals byte 6 plus 8. The sum from index 1 through the final checksum is zero modulo 256 for ordinary frames.
- Preserve all eight startup literals. Start at 1 s, send HS1–6 at 500 ms intervals, wait 2500 ms to HS7, 500 ms to HS8 and 1500 ms to ready. HS5 ends FE despite the general calculation giving FB. No capture authorizes changing this.
- RX scans 02 00 03. A 17-byte type 90 response uses command/value at 14/15. A 16-byte type 90 response ends in a checksum at 15. No success status is inferred.
- Power 80 uses 30/31 for on/off. A0 fan uses 41/31/32/34/36 for AUTO/QUIET/LOW/MEDIUM/HIGH. B0 mode uses 41–45 for AUTO/COOL/HEAT/DRY/FAN. B3 uses integer 16–30 decimal. BB/BE use signed room/outdoor bytes excluding 7F.
- Type 11, length 22 uses E4/E5 at 12 and data from 13. Type 90, length 24 uses 14 and 15. A 70-byte D8 candidate uses ID at 14 and 24 little-endian pairs at 21–68. Reject 69 bytes because index 68 would also be the checksum.

## Experimental interpretations

E4 D0/D1 are candidate TC/TCJ and D2 is raw fan data. E5 D0–2 are candidate TD/TS/TE. D3 and D6 remain raw load and IAC. Temperature sentinel and scaling require measurement. D8 buckets, Wh unit, increment resolution and reset time need independent evidence. The mean estimate is delta Wh × 3600000 / elapsed ms. Equal readings do not establish zero consumption.

## Local policies, not wire requirements

RX retains at most 263 bytes and rescans incomplete data after 1 s idle. A 250 ms worker also schedules a verification GET after at least 500 ms and expires each request at 5 s. A matching readback after GET is evidence of state, not a transaction ID. An ON readback is required before delayed mode (minimum 800 ms). Power older than 90 s requires refresh and a new user request. A newer control can supersede an earlier check. Already transmitted commands cannot be withdrawn.

D8 uses uptime where available, a 30 s minimum interval, 150 s sample/estimate freshness and a 600 s accumulation limit. Counter decrease, local HH:MM wrap, or a wall/uptime discrepancy over 5 s restarts the baseline. A long sample gap resets it too. These thresholds assume roughly 60.5 s polling. The local numeric VC holds the last estimate, including across stale intervals.
