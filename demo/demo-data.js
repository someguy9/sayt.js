/*
 * Client-side data source for the sayt.js demo. It's passed to sayt() as the
 * `src` option, so the demo runs on a static host (GitHub Pages) with no
 * backend:
 *
 *     sayt(input, { src: window.saytDemoSearch });
 *
 * A real integration would usually point `src` at a URL instead (see
 * sayt-json.php or examples/nextjs). Either way it returns the same sections.
 */

(function () {
    // Country names come from the browser (Intl.DisplayNames), so they stay
    // current and need no hand-kept list.
    const regions = new Intl.DisplayNames(['en'], { type: 'region' });
    const countries = ('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ ' +
        'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' +
        'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP ' +
        'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT ' +
        'MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW ' +
        'SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG ' +
        'UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW').split(' ').map((code) => ({ title: regions.of(code) }));

    const docs = 'https://github.com/someguy9/sayt.js#';
    const pages = [
        { title: 'Install', url: docs + 'install', description: 'Add one script and one stylesheet. No build step.', keywords: 'setup download script css' },
        { title: 'Options', url: docs + 'options', description: 'Every setting, from minChars to onSelect.', keywords: 'settings config api' },
        { title: 'JSON structure', url: docs + 'json-structure', description: 'The sections and results your backend returns.', keywords: 'data format response api backend' },
        { title: 'Keyboard', url: docs + 'keyboard', description: 'Arrow keys, Enter and Esc work the way people expect.', keywords: 'keys shortcuts arrows' },
        { title: 'Accessibility', url: docs + 'accessibility', description: 'A real ARIA combobox that screen readers announce.', keywords: 'a11y aria screen reader' },
        { title: 'Styling', url: docs + 'styling', description: 'Retheme it with a few CSS variables, dark mode included.', keywords: 'css theme dark colors design' },
        { title: 'Backend examples', url: docs + 'backend-examples', description: 'PHP, Next.js, or no backend at all.', keywords: 'php nextjs server api' }
    ];

    // Andy's own photos (unsplash.com/@someguy). Thumbnails are requested at
    // 2x the 44px they display at.
    const photo = (id) => 'https://images.unsplash.com/photo-' + id + '?w=88&h=88&fit=crop&auto=format&q=70';
    const photos = [
        { title: 'U.S. Capitol in the fall', image: photo('1733183653125-b144d91fb9e1'), url: 'https://unsplash.com/photos/coNsWnzgcXY', description: 'Washington, D.C.', keywords: 'dc usa united states autumn leaves building' },
        { title: 'Gateway Arch reflected in a pond', image: photo('1698621643294-73a54d19bcde'), url: 'https://unsplash.com/photos/njGcNg7x1gY', description: 'St. Louis, Missouri', keywords: 'usa united states fall autumn monument' },
        { title: 'Photographer at Union Station', image: photo('1731895652807-232a86184e28'), url: 'https://unsplash.com/photos/ikMoAPVg29c', description: 'St. Louis, Missouri', keywords: 'usa united states camera canon fall autumn' },
        { title: 'Fern leaf in the dark', image: photo('1698934294883-2dfaf5a538f3'), url: 'https://unsplash.com/photos/7LWG2hQx9lo', description: 'Hoh Rainforest, Olympic National Park', keywords: 'washington usa united states plant nature forest' },
        { title: 'Heart in yellow ginkgo leaves', image: photo('1700151681046-c5bf81243534'), url: 'https://unsplash.com/photos/FzhcxODpICE', description: 'A rainy fall day', keywords: 'autumn love leaves bricks' },
        { title: 'Ginkgo leaves after the rain', image: photo('1700151817218-b4243b70fc83'), url: 'https://unsplash.com/photos/Dt7C--Dm9OA', description: 'Autumn on the ground', keywords: 'fall yellow water droplets' },
        { title: 'Department of Education building', image: photo('1732721093883-fe195a95cc07'), url: 'https://unsplash.com/photos/YoX2pfRnTn4', description: 'Brutalist architecture, Washington, D.C.', keywords: 'dc usa united states government' },
        { title: 'White government building', image: photo('1733282218946-979cd67ec354'), url: 'https://unsplash.com/photos/cv2LzS0UQmU', description: 'Classical architecture, clear sky', keywords: 'landmark columns' }
    ];

    // Best matches first: names that start with the query, then names with a
    // word that starts with it, then anything containing it.
    function find(list, query, limit) {
        const q = query.trim().toLowerCase();
        return list
            .map((item) => {
                const title = item.title.toLowerCase();
                const rank = title.startsWith(q) ? 0
                    : (' ' + title).includes(' ' + q) ? 1
                    : title.includes(q) ? 2
                    : ((item.description || '') + ' ' + (item.keywords || '')).toLowerCase().includes(q) ? 3
                    : -1;
                return { item, rank };
            })
            .filter((m) => m.rank !== -1)
            .sort((a, b) => a.rank - b.rank)
            .slice(0, limit)
            .map((m) => m.item);
    }

    window.saytDemoSearch = function (query) {
        return [
            { section: { title: 'Countries' }, data: find(countries, query, 4) },
            { section: { title: 'Docs' }, data: find(pages, query, 3) },
            { section: { title: 'Photos by Andy' }, data: find(photos, query, 3) }
        ];
    };
})();
