# Toshiba CN22 · V7.10-review

Bench candidate for The Pill by Shelly. The baseline is V7.9-review at e0c78fe. No model or firmware has passed a documented V7.10 hardware trial. The controller starts transmitting automatically when its script starts. Keep live installations unchanged.

- [Setup and component IDs](SETUP.md) · [Harness assumptions](WIRING_FI.md) · [English drawing](docs/wiring-diagram-en.svg)
- [Protocol evidence](PROTOCOL.md) · [Regression and hardware tests](TEST_RESULTS.md) · [Work queue](TODO.md)
- [Known risks](KNOWN_ISSUES.md) · [License review](LICENSE_PROPOSAL.md) · [Historical V7.9 audit](AUDIT_FI.md)

The two manual installers create five and four components. Only toshiba.js is the controller. No site automation, COP, embedded credentials, HTTP endpoints, MQTT control or automatic discovery. A mode change can power up a known-off unit. One outstanding control is verified at a time. Wait for verification before issuing another command.

## Provenance

The baseline derives from supplied V7.8/V7.9 scripts and the separately supplied V7.9 controller core. Installers came from pasted source with formatting escapes removed. No copyright header, revision or list of borrowed code was provided. The Suzumi reference is marked GPL-3.0 upstream. Its use as a reference does not establish a code lineage. No new dependency or external source code was imported for this review. Diagram sources are project drawings based on the supplied harness notes. Record source revisions and applicable notices before choosing a license.
