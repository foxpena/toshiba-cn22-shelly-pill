# Verification queue

1. Confirm isolation, converter supply and IO paths against [the harness](WIRING_FI.md). Record the exact hardware and firmware in [MODELS.md](MODELS.md).
2. Run [the bench plan](TEST_RESULTS.md) with redacted traffic. Capture HS5 and 16-byte replies before proposing wire changes.
3. Validate estimates against a reference meter across idle, low load, rollover and unavailable time. Measure script memory and callback latency over 24–72 h.
4. Verify MQTT outages and HA expiry. Keep automatic Discovery separate until reconnect, birth, unique IDs and removal have been tested.
5. Establish source and image provenance and required notices before licensing. Merge only after explicit review.
