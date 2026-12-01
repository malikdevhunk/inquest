# Tasks — inquest protocol

- [x] 1. Load and normalise fixture cases; reject unknown ids.
- [x] 2. Build the witness list; missing fields answer "not in the record".
- [x] 3. Implement the invariant language with BigInt and missing-identifier handling.
- [x] 4. Render a deterministic verdict letter and SHA-256 seal.
- [x] 5. Ship official fixtures and unit tests (failed-swap, clean-transfer, stale-oracle).
- [x] 6. Serve the local chamber and the JSON API.
- [x] 6b. Polish the chamber and add a static GitHub Pages build (`docs/`).
- [ ] 7. Open the folder in Kiro and continue the build from these specs (Saddam).
- [ ] 8. Stretch: read-only testnet lookup, or an MCP wrapper.
- [ ] 9. Download the sealed verdict letter as a plain-text file. Add a helper in `src/` that returns a filename `inquest-<case-id>-<first eight characters of the seal>.txt` and the exact letter body that was hashed. Cover this with a unit test in `tests/`. In the chamber, add a Download letter button beside Copy letter that downloads that file. Do not change the seal algorithm or the letter text.
