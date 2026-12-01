// Runs sayt.js inside jsdom: `npm test`.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const source = fs.readFileSync(path.join(__dirname, '..', 'sayt.js'), 'utf8');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function setup(options, html = '<form><input id="q"></form>') {
    const dom = new JSDOM('<!DOCTYPE html><body>' + html + '</body>', { runScripts: 'outside-only', url: 'https://example.com/' });
    const { window } = dom;
    window.eval(source);
    const input = window.document.querySelector('input');
    input.focus();
    const api = window.sayt(input, Object.assign({ delay: 0 }, options));
    const box = window.document.querySelector('[role="listbox"]');
    async function type(value) {
        input.value = value;
        input.dispatchEvent(new window.Event('input'));
        await sleep(5);
    }
    function key(name) {
        const e = new window.KeyboardEvent('keydown', { key: name, cancelable: true });
        input.dispatchEvent(e);
        return e;
    }
    const open = () => box.style.display !== 'none';
    return { window, input, box, api, type, key, open };
}

const one = (items) => () => [{ section: { title: 'Things' }, data: items }];

test('escapes titles by default and highlights the query', async () => {
    const { box, type } = setup({ src: one([{ title: '<img src=x onerror=alert(1)> Canada' }]) });
    await type('can');
    const title = box.querySelector('.sayt-title');
    assert.equal(box.querySelector('img'), null);
    assert.equal(title.textContent, '<img src=x onerror=alert(1)> Canada');
    assert.equal(title.querySelector('mark').textContent, 'Can');
});

test('allowHTML renders HTML as given', async () => {
    const { box, type } = setup({ allowHTML: true, src: one([{ title: 'A <b>bold</b> one' }]) });
    await type('bo');
    assert.equal(box.querySelector('.sayt-title b').textContent, 'bold');
});

test('drops javascript: URLs', async () => {
    const { box, type } = setup({ src: one([{ title: 'Bad', url: ' java\tscript:alert(1)' }, { title: 'Good', url: '/ok' }]) });
    await type('xx');
    const rows = box.querySelectorAll('[role="option"]');
    assert.equal(rows[0].hasAttribute('href'), false);
    assert.equal(rows[1].getAttribute('href'), '/ok');
});

test('inputs without an id still get unique box ids', () => {
    const dom = new JSDOM('<input><input>', { runScripts: 'outside-only' });
    dom.window.eval(source);
    dom.window.document.querySelectorAll('input').forEach((input) => dom.window.sayt(input, { src: () => [] }));
    const ids = [...dom.window.document.querySelectorAll('[role="listbox"]')].map((box) => box.id);
    assert.equal(new Set(ids).size, 2);
    assert.ok(ids.every((id) => id && id !== '-sayt'));
});

test('arrow keys move the active option and Enter fills the input', async () => {
    const { input, box, type, key, open } = setup({ src: one([{ title: 'Canada' }, { title: 'Cameroon' }]) });
    await type('ca');
    assert.ok(open());
    key('ArrowDown');
    key('ArrowDown');
    const active = box.querySelector('[aria-selected="true"]');
    assert.equal(active.textContent, 'Cameroon');
    assert.equal(input.getAttribute('aria-activedescendant'), active.id);
    const e = key('Enter');
    assert.ok(e.defaultPrevented, 'Enter on a result must not submit the form');
    assert.equal(input.value, 'Cameroon');
    assert.ok(!open());
});

test('ArrowDown reopens closed results', async () => {
    const { type, key, open } = setup({ src: one([{ title: 'Canada' }]) });
    await type('ca');
    key('Escape');
    assert.ok(!open());
    key('ArrowDown');
    assert.ok(open());
});

test('onSelect can take over with preventDefault', async () => {
    let picked = null;
    const { input, type, key } = setup({
        src: one([{ title: 'Canada', id: 7 }]),
        onSelect: (item, event) => { picked = item; event.preventDefault(); }
    });
    await type('ca');
    key('ArrowDown');
    key('Enter');
    assert.equal(picked.id, 7);
    assert.equal(input.value, 'ca');
});

test('a slow response for an old query never replaces a newer one', async () => {
    const { box, type } = setup({
        src: (q) => new Promise((resolve) => setTimeout(() => resolve([{ data: [{ title: q }] }]), q === 'aa' ? 40 : 1))
    });
    await type('aa');
    await type('ab');
    await sleep(60);
    assert.equal(box.querySelector('.sayt-title').textContent, 'ab');
});

test('shows noResultsText and errorText', async () => {
    const empty = setup({ src: () => [] });
    await empty.type('zz');
    assert.equal(empty.box.textContent, 'No results.');

    const original = console.error;
    console.error = () => {};
    const broken = setup({ src: () => { throw new Error('down'); } });
    await broken.type('zz');
    console.error = original;
    assert.equal(broken.box.textContent, 'Search failed. Try again.');
    assert.ok(broken.open());
});

test('section limit, headings and the see-all row', async () => {
    let submitted = false;
    const { box, window, type } = setup({
        showSectionHeadings: true,
        seeAllLink: 'Everything',
        src: () => [{ section: { title: 'Two', limit: 2 }, data: [{ title: 'a1' }, { title: 'a2' }, { title: 'a3' }] }]
    });
    window.document.querySelector('form').requestSubmit = () => { submitted = true; };
    await type('aa');
    assert.equal(box.querySelector('[role="group"] .sayt-heading').textContent, 'Two');
    const rows = box.querySelectorAll('[role="option"]');
    assert.equal(rows.length, 3);
    rows[2].click();
    assert.ok(submitted);
});

test('destroy removes the box and stops listening', async () => {
    let calls = 0;
    const { window, input, api, type } = setup({ src: () => { calls++; return []; } });
    api.destroy();
    await type('abc');
    assert.equal(calls, 0);
    assert.equal(window.document.querySelector('[role="listbox"]'), null);
    assert.equal(input.hasAttribute('role'), false);
});
