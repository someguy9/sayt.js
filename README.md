![sayt.js](sayt-logo.svg)

sayt.js shows search results in a dropdown as you type. One dropdown can mix sections, images, descriptions and links, which is what most autocomplete plugins make hard. It has no dependencies and is under 5 KB gzipped.

**[Try the live demo →](https://someguy9.github.io/sayt.js/)**

Install
=======

Add the two files to your page:

```html
<link rel="stylesheet" href="sayt.css">
<script src="sayt.js"></script>
```

Or leave out the `<link>` and pass `includeCSS: true`, and sayt.js loads `sayt.css` from the folder it was loaded from.

`sayt.js` is UMD, so in a bundled project you can `import sayt from './sayt.js'` (or `require` it) and import `sayt.css` yourself. TypeScript types are in `sayt.d.ts`. [Download the latest copy](https://github.com/someguy9/sayt.js/archive/refs/heads/master.zip).

Usage
=====

```javascript
sayt(document.querySelector('#search'), {
  src: '/search'
});
```

That's all you need. A URL `src` is requested as `GET /search?query=<text>` and has to return the [JSON structure](#json-structure) below. You can also pass a function instead of a URL and filter your data in the browser with no backend:

```javascript
sayt(document.querySelector('#search'), {
  src: (query) => [
    { section: { title: 'Fruit' }, data: fruit.filter((f) => f.title.toLowerCase().includes(query.toLowerCase())) }
  ]
});
```

The function can return the array or a Promise of it. `sayt()` returns `{ close(), destroy() }`. Call `destroy()` when the input goes away, for example when a single-page app unmounts it.

Keyboard
========

- **Type**: results appear once `minChars` characters are in, `delay` ms after the last keystroke. Pasting and IME input work too.
- **↓ / ↑**: move through the results. ↓ also reopens closed results.
- **Enter**: open the selected result. With nothing selected, the surrounding form submits as usual.
- **Esc**: close the results.
- **Tab or click elsewhere**: close the results.

Picking a result that has a `url` follows the link. Picking one without a `url` puts its title in the input, like a normal autocomplete. Use `onSelect` to do something else:

```javascript
sayt(input, {
  src: '/search',
  onSelect(item, event) {
    event.preventDefault(); // skip the default (following the link or filling the input)
    addToCart(item.id);
  }
});
```

Options
=======

| Name | Default | Description |
| ---- | ------- | ----------- |
| src | (required) | A URL that returns the JSON below, or a function `(query) => sections` that returns it (or a Promise of it) |
| minChars | `2` | Characters needed before a search starts |
| delay | `150` | Milliseconds to wait after the last keystroke before searching |
| showSectionHeadings | `false` | Show each section's title, useful when you have several kinds of results |
| showDescription | `true` | Show `description` fields |
| showImages | `true` | Show `image` fields |
| highlight | `true` | Wrap the typed text in `<mark>` inside titles |
| allowHTML | `false` | Insert `title`, `description` and section titles as HTML instead of text. Only turn this on if your data source escapes anything users can type |
| onSelect | `null` | `(item, event) => {}` called when a result is picked. Call `event.preventDefault()` to skip the default |
| seeAllLink | `false` | `true` adds a "See all results" row that submits the surrounding form. Pass a string to change the label |
| noResultsText | `"No results."` | Shown when nothing matches |
| errorText | `"Search failed. Try again."` | Shown when `src` fails or throws |
| inputWidth | width of the input | Width of the dropdown in px |
| inputId | `"%-sayt"` | ID of the dropdown. `%` becomes the input's ID (or a generated one if it has none) |
| classPrefix | `"sayt-"` | Prefix for every generated class. Change it to drop the default CSS and style from scratch |
| includeCSS | `false` | Load `sayt.css` from the folder `sayt.js` was loaded from, once per page |

JSON structure
==============

`src` returns an array of sections:

```json
[
  {
    "section": { "title": "Countries", "limit": 5 },
    "data": [
      { "title": "Canada" },
      {
        "title": "Banff National Park",
        "description": "Text shown under the title",
        "image": "https://example.com/banff.jpg",
        "url": "https://example.com/banff"
      }
    ]
  }
]
```

- `section.title` is shown when `showSectionHeadings` is on. `section.limit` caps how many of that section's results show. Both are optional.
- `title`, `description`, `image` and `url` are all optional. Any other fields are passed through to `onSelect` untouched.
- Text is escaped for you, so send plain text. If you want your own markup in titles, turn on `allowHTML` and escape user input yourself.
- `url` can't be a `javascript:`, `data:` or `vbscript:` link; those are dropped.

Styling
=======

`sayt.css` is built on CSS variables, so a few lines retheme it:

```css
.sayt-box {
  --sayt-bg: #fff;
  --sayt-text: #1f2522;
  --sayt-muted: #5d6762;
  --sayt-active: #f0f2f0;   /* selected row */
  --sayt-mark: #fdeaa0;     /* highlighted match */
  --sayt-radius: 12px;
  --sayt-shadow: 0 12px 32px rgb(0 0 0 / 0.12);
}
```

Dark mode follows your page's `color-scheme`. Declare `color-scheme: light dark` on `:root` and the dropdown switches with the system. Pages that don't declare it stay light.

The dropdown is positioned under the input inside the input's offset parent, so give a wrapper `position: relative` if the dropdown lands in the wrong place. While a search is running the input has the `sayt-thinking` class, which you can use for a spinner.

Accessibility
=============

The input is an ARIA `combobox` and the dropdown a `listbox`. Each result is an `option`, sections are labelled `group`s, and `aria-expanded`, `aria-activedescendant` and `aria-selected` stay in sync as you type and arrow through results. A hidden live region announces how many results came back. Mouse hover and the arrow keys share one active row.

Backend examples
================

`src` just needs to return the JSON above, so any backend works:

- **PHP**: [sayt-json.php](sayt-json.php)
- **Next.js (App Router)**: [examples/nextjs](examples/nextjs)
- **No backend**: pass a function as `src`. The [demo](index.html) does this with [demo/demo-data.js](demo/demo-data.js), which is why it runs on GitHub Pages.

Run the demo locally with `npm run demo` and open <http://localhost:8765>. Run the tests with `npm install && npm test`.

Upgrading from 1.x
==================

- Titles and descriptions are now escaped. If your backend HTML-escaped them, stop (or you'll see `&amp;`), or set `allowHTML: true` to keep the old behavior.
- The `onclick` field is gone because inline handlers break under a Content Security Policy. Use `onSelect` instead.
- `section.num` was never used and is no longer documented. It's harmless if you still send it.
- Generated classes are all prefixed now: `.title` is `.sayt-title`, `.description` is `.sayt-description`, `.preview` is `.sayt-image`, `.data` is `.sayt-text`, `.sayt-noresults` is `.sayt-message`, and the selected row is `.sayt-result[aria-selected="true"]` instead of `.selected`.
- The dropdown is a `<div>` of options instead of a `<ul>` of `<li>`s.

License
=======

MIT. Made by [Andy Feliciotti](https://drawne.com/).
