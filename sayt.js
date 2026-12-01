/*
 * sayt.js - dependency-free search-as-you-type
 *
 * https://github.com/someguy9/sayt.js
 */

(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.sayt = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {
    // Remember where this file was loaded from (only knowable while it runs)
    // so `includeCSS` can find sayt.css next to it.
    const scriptSrc = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : '';
    let instances = 0;

    function el(tag, className, attrs) {
        const node = document.createElement(tag);
        if (className) {
            node.className = className;
        }
        for (const name in attrs) {
            node.setAttribute(name, attrs[name]);
        }
        return node;
    }

    // Browsers ignore control characters and spaces inside a scheme, so strip
    // them before checking: "java\tscript:" is still javascript:.
    function safeUrl(url) {
        const scheme = String(url).replace(/[\u0000- ]/g, '').toLowerCase();
        return /^(javascript|data|vbscript):/.test(scheme) ? '' : String(url);
    }

    // Append `text` to `parent`, wrapping each case-insensitive match of
    // `query` in <mark>.
    function appendHighlighted(parent, text, query) {
        const needle = query.trim().toLowerCase();
        const hay = text.toLowerCase();
        let from = 0;
        let at = needle ? hay.indexOf(needle) : -1;
        while (at !== -1) {
            parent.append(text.slice(from, at), el('mark'));
            parent.lastChild.textContent = text.slice(at, at + needle.length);
            from = at + needle.length;
            at = hay.indexOf(needle, from);
        }
        parent.append(text.slice(from));
    }

    function sayt(input, options) {
        options = Object.assign({
            src: null,
            inputId: '%-sayt',
            classPrefix: 'sayt-',
            noResultsText: 'No results.',
            errorText: 'Search failed. Try again.',
            inputWidth: null,
            minChars: 2,
            delay: 150,
            showSectionHeadings: false,
            showDescription: true,
            showImages: true,
            highlight: true,
            allowHTML: false,
            includeCSS: false,
            seeAllLink: false,
            onSelect: null
        }, options);

        const cls = (name) => options.classPrefix + name;
        const n = ++instances;
        const box = el('div', cls('box'), { role: 'listbox', 'aria-label': 'Search results' });
        box.id = options.inputId.replace('%', input.id || 'sayt-' + n);
        box.style.display = 'none';
        box.style.position = 'absolute';

        // Screen readers hear the result count here; arrowing through options
        // is announced through aria-activedescendant.
        const status = el('div', '', { role: 'status' });
        status.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';

        input.insertAdjacentElement('afterend', box);
        box.insertAdjacentElement('afterend', status);

        if (options.includeCSS && scriptSrc && !document.querySelector('link[data-sayt-css]')) {
            const link = el('link', '', { rel: 'stylesheet', href: new URL('sayt.css', scriptSrc).href, 'data-sayt-css': '' });
            document.head.appendChild(link);
        }

        const inputAttrs = {
            autocomplete: 'off',
            role: 'combobox',
            'aria-autocomplete': 'list',
            'aria-expanded': 'false',
            'aria-controls': box.id
        };
        for (const name in inputAttrs) {
            input.setAttribute(name, inputAttrs[name]);
        }

        let prevQuery = '';   // query that produced the current box contents
        let timer = null;     // debounce timer
        let controller = null;
        let seq = 0;          // bumped per search; stale responses are dropped
        let rows = [];        // rendered option elements
        let results = [];     // item (or 'see-all') behind each option
        let index = -1;       // active option
        const listeners = new AbortController();
        const on = (target, type, fn) => target.addEventListener(type, fn, { signal: listeners.signal });

        function isOpen() {
            return box.style.display !== 'none';
        }

        function positionBox() {
            const width = options.inputWidth != null ? options.inputWidth : input.offsetWidth;
            box.style.width = width + 'px';
            box.style.top = (input.offsetTop + input.offsetHeight) + 'px';
            box.style.left = input.offsetLeft + 'px';
        }

        function show() {
            positionBox();
            box.style.display = '';
            input.setAttribute('aria-expanded', 'true');
        }

        function hide() {
            box.style.display = 'none';
            input.setAttribute('aria-expanded', 'false');
            select(-1);
        }

        // `reveal` scrolls the option into view: for the keyboard only, since
        // scrolling under a moving mouse makes the list jump.
        function select(i, reveal) {
            index = i;
            rows.forEach((option, n) => option.setAttribute('aria-selected', n === i ? 'true' : 'false'));
            const active = rows[i];
            if (active) {
                input.setAttribute('aria-activedescendant', active.id);
                if (reveal && active.scrollIntoView) {
                    active.scrollIntoView({ block: 'nearest' });
                }
            } else {
                input.removeAttribute('aria-activedescendant');
            }
        }

        function setText(node, value, query) {
            if (options.allowHTML) {
                node.innerHTML = value;
            } else if (query && options.highlight) {
                appendHighlighted(node, String(value), query);
            } else {
                node.textContent = value;
            }
        }

        function textOf(value) {
            if (!options.allowHTML) {
                return String(value);
            }
            const tmp = document.createElement('div');
            tmp.innerHTML = value;
            return tmp.textContent;
        }

        function addOption(parent, item, query) {
            const url = item.url ? safeUrl(item.url) : '';
            const option = el(url ? 'a' : 'div', cls('result'), { role: 'option', id: box.id + '-opt-' + rows.length });
            if (url) {
                option.href = url;
                option.tabIndex = -1;
            }
            if (item.image && options.showImages) {
                const img = el('img', cls('image'), { src: item.image, alt: '', loading: 'lazy', decoding: 'async' });
                img.addEventListener('error', () => img.remove());
                option.append(img);
            }
            const text = el('span', cls('text'));
            if (item.title != null) {
                const title = el('span', cls('title'), { dir: 'auto' });
                setText(title, item.title, query);
                text.append(title);
            }
            if (item.description && options.showDescription) {
                const desc = el('span', cls('description'), { dir: 'auto' });
                setText(desc, item.description);
                text.append(desc);
            }
            option.append(text);
            parent.append(option);
            rows.push(option);
            results.push(item);
        }

        function message(text) {
            const msg = el('div', cls('message'));
            msg.textContent = text;
            box.replaceChildren(msg);
            rows = [];
            results = [];
            status.textContent = text;
        }

        function render(data, query) {
            const sections = (Array.isArray(data) ? data : []).filter((s) => s && s.data && s.data.length > 0);
            box.replaceChildren();
            rows = [];
            results = [];

            if (sections.length === 0) {
                message(options.noResultsText);
            } else {
                sections.forEach((s, g) => {
                    const section = s.section || {};
                    let parent = box;
                    if (options.showSectionHeadings && section.title) {
                        const headingId = box.id + '-group-' + g;
                        parent = el('div', cls('group'), { role: 'group', 'aria-labelledby': headingId });
                        const heading = el('div', cls('heading'), { id: headingId, role: 'presentation' });
                        setText(heading, section.title);
                        parent.append(heading);
                        box.append(parent);
                    }
                    const limit = Number(section.limit) || s.data.length;
                    s.data.slice(0, limit).forEach((item) => addOption(parent, item, query));
                });
                const count = rows.length;
                if (options.seeAllLink) {
                    addOption(box, { title: typeof options.seeAllLink === 'string' ? options.seeAllLink : 'See all results' });
                    rows[count].classList.add(cls('see-all'));
                    results[count] = 'see-all';
                }
                status.textContent = count + (count === 1 ? ' result' : ' results') + ' available.';
            }
            index = -1;
            input.removeAttribute('aria-activedescendant');

            // Don't pop open under a user who has already tabbed away; refocusing
            // the input shows the results instead (see the focus handler).
            if (document.activeElement === input) {
                show();
            }
        }

        // options.src is either a URL (fetched as GET src?query=...) or a
        // function returning the sections array, or a Promise resolving to it.
        function fetchResults(query, signal) {
            if (typeof options.src === 'function') {
                return Promise.resolve().then(() => options.src(query));
            }
            const url = new URL(options.src, window.location.href);
            url.searchParams.set('query', query);
            return fetch(url, { signal }).then((response) => {
                if (!response.ok) {
                    throw new Error(response.status + ' ' + response.statusText);
                }
                return response.json();
            });
        }

        function cancel() {
            clearTimeout(timer);
            seq++;
            if (controller) {
                controller.abort();
                controller = null;
            }
            input.classList.remove(cls('thinking'));
        }

        function search(query) {
            cancel();
            const mySeq = seq;
            controller = new AbortController();
            input.classList.add(cls('thinking'));

            fetchResults(query, controller.signal)
                .then((data) => {
                    if (mySeq !== seq) {
                        return; // superseded by a newer query
                    }
                    input.classList.remove(cls('thinking'));
                    prevQuery = query;
                    render(data, query);
                })
                .catch((error) => {
                    if (mySeq !== seq) {
                        return; // aborted or superseded
                    }
                    input.classList.remove(cls('thinking'));
                    prevQuery = '';
                    console.error('sayt:', error);
                    message(options.errorText);
                    if (document.activeElement === input) {
                        show();
                    }
                });
        }

        // Pick option i. Links navigate unless onSelect calls
        // event.preventDefault(); other items fill the input with their title
        // unless onSelect does.
        function choose(i, event) {
            const item = results[i];
            if (item === 'see-all') {
                event.preventDefault();
                hide();
                if (input.form) {
                    input.form.requestSubmit();
                }
                return;
            }
            if (options.onSelect) {
                options.onSelect(item, event);
            }
            if (!rows[i].hasAttribute('href')) {
                if (!event.defaultPrevented && item.title != null) {
                    input.value = textOf(item.title);
                    prevQuery = ''; // the open results belong to the old query
                }
                event.preventDefault();
            }
            hide();
        }

        function onInput(e) {
            if (e.isComposing) {
                return; // wait for compositionend so IME input searches once, whole
            }
            const query = input.value;
            cancel();
            if (query.trim().length < options.minChars) {
                hide();
            } else {
                timer = setTimeout(() => search(query), options.delay);
            }
        }

        // `input` rather than keyup so paste, cut, IME and autofill all search.
        on(input, 'input', onInput);
        on(input, 'compositionend', onInput);

        // keydown rather than keyup so preventDefault() can stop the caret
        // jumping and the surrounding form submitting when Enter picks a result.
        on(input, 'keydown', (e) => {
            if (e.isComposing) {
                return; // Enter/arrows belong to the IME candidate window
            }
            if (!isOpen()) {
                if (e.key === 'ArrowDown' && input.value.trim().length >= options.minChars) {
                    e.preventDefault();
                    if (input.value === prevQuery) {
                        show();
                    } else {
                        search(input.value);
                    }
                }
                return;
            }
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (index + 1 < rows.length) {
                    select(index + 1, true);
                }
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                select(index - 1 < -1 ? -1 : index - 1, true);
            } else if (e.key === 'Escape') {
                e.preventDefault();
                hide();
            } else if (e.key === 'Enter' && rows[index]) {
                e.preventDefault();
                rows[index].click(); // runs the box click handler, then the link
            }
        });

        // Keep the input focused while clicking inside the box; otherwise blur
        // would hide it before the click lands on a result.
        on(box, 'mousedown', (e) => e.preventDefault());

        // The pointer and the arrow keys share one active option, so there's
        // never a hover highlight and a keyboard highlight at the same time.
        on(box, 'pointermove', (e) => {
            const i = rows.indexOf(e.target.closest('[role="option"]'));
            if (i !== -1 && i !== index) {
                select(i);
            }
        });
        on(box, 'pointerleave', () => select(-1));

        on(box, 'click', (e) => {
            const i = rows.indexOf(e.target.closest('[role="option"]'));
            if (i !== -1) {
                choose(i, e);
            }
        });

        on(input, 'focus', () => {
            if (input.value !== '' && input.value === prevQuery && box.firstChild) {
                show();
            }
        });

        on(input, 'blur', hide);

        on(window, 'resize', () => {
            if (isOpen()) {
                positionBox();
            }
        });

        return {
            close: hide,
            destroy() {
                cancel();
                listeners.abort();
                box.remove();
                status.remove();
                ['role', 'aria-autocomplete', 'aria-expanded', 'aria-controls', 'aria-activedescendant'].forEach((name) => input.removeAttribute(name));
            }
        };
    }

    return sayt;
}));
