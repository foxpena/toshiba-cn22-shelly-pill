# Release blockers and remaining risks

- Conflicting connector diagram. Pin numbers, isolation and voltage references unresolved.
- HS5 checksum exception. Startup ignores replies. ACK semantics unknown.
- Power/fan state can be optimistic. No bounded verification. A delayed mode request may override newer input.
- Corrupt lengths can consume valid traffic. No partial-frame timeout. Verbose logs and array copies require a long-run test.
- D8 layout and units provisional. A zero delta can yield misleading zero watts. Retained values may be stale.
- No automatic Discovery, offline notification or MQTT command interface.
- Hardware, firmware, model coverage and source licensing remain unverified.

See [audit](AUDIT_FI.md) for reproduction and acceptance criteria.
