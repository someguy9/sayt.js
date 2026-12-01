# sayt.js notes

## Library
- Text is escaped by default (built with DOM APIs, never string HTML). `allowHTML` opts into `innerHTML`; `highlight` only applies when it's off.
- `url` passes through `safeUrl()`, which drops `javascript:`, `data:` and `vbscript:` after stripping control characters and spaces.
- Every class goes through `cls()` so `classPrefix` covers everything. The selected row is `[aria-selected="true"]`, no extra class.
- Listeners are registered with one `AbortController` signal so `destroy()` removes all of them.
- `includeCSS` uses `document.currentScript`, captured when the file first runs. It's empty when bundled, so the option does nothing there (by design: bundlers import the CSS).
- Mouse and keyboard share one active option (`pointermove` selects, `pointerleave` clears).
- Stale responses are dropped with a sequence number; URL fetches are also aborted.
- jsdom has no `scrollIntoView`, hence the guard in `select()`.

## Demo (`index.html`, `demo/`)
- Styled with drawne.com's "Vermont Fall" tokens (see ~/WebDev/drawne/docs/design.md) and Allo (OFL, copied from drawne with its license in `demo/`).
- The dropdown is themed only through `--sayt-*` variables, which doubles as the styling example.
- Country names come from `Intl.DisplayNames`, so the list doesn't go stale. Photos are Andy's own Unsplash shots (unsplash.com/@someguy); image IDs come from each photo page's og:image (the profile page mixes in blur placeholders). Thumbnails are sized `w=88` (2x of 44px).
- `demo/logo.svg` and `demo/favicon.svg` are generated from the path in `sayt-logo.svg` (solid fill, no gradient). The README still uses the gradient original.
