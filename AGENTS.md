# sayt.js

Dependency-free search-as-you-type dropdown. One file of logic (`sayt.js`, UMD), one stylesheet (`sayt.css`), types in `sayt.d.ts`. Not published to npm; people grab the files from GitHub.

## Commands
- Tests: `npm install && npm test` (node:test + jsdom, `test/sayt.test.js`).
- Demo: `npm run demo`, then http://localhost:8765. Live demo is GitHub Pages serving `index.html` from `master`, so pushing master changes the live demo.

## Rules
- No runtime dependencies and no build step. Keep `sayt.js` readable as shipped and under 5 KB gzipped (the demo and README claim it).
- Keep `sayt.js`, `sayt.d.ts`, the README options table and the tests in sync when an option changes.
- Andy commits himself: leave changes uncommitted unless he asks.
- Library internals, the demo's design and gotchas: [docs/notes.md](docs/notes.md).
