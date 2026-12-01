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

    // Thumbnails are requested at 2x the 44px they display at.
    const photo = (id) => 'https://images.unsplash.com/photo-' + id + '?w=88&h=88&fit=crop&auto=format&q=70';
    const photos = [
        { title: 'Palm trees from above, Los Angeles', image: photo('1570658379397-89d15db1b0de'), url: 'https://unsplash.com/photos/z2fkN9iVg5Y', description: 'Drone shot, United States', keywords: 'california usa united states drone' },
        { title: 'U.S. Capitol, Washington', image: photo('1574365379583-54937ea00cb8'), url: 'https://unsplash.com/photos/EmSWJzRYxG0', description: 'Architecture, United States', keywords: 'dc usa united states building' },
        { title: 'Cherry blossom trees', image: photo('1618020298919-50f9d16f67b8'), url: 'https://unsplash.com/photos/6dlG3Te05kQ', description: 'Spring by the water', keywords: 'spring flowers pink japan' },
        { title: 'Night road time-lapse', image: photo('1625672168318-cb3ceb43ea39'), url: 'https://unsplash.com/photos/1S9-KoIg4l0', description: 'Long exposure', keywords: 'car lights highway' },
        { title: 'iPhone on a desk', image: photo('1633029816532-99d4bc2d9f4e'), url: 'https://unsplash.com/photos/Q38BCLg2RIY', description: 'Product shot', keywords: 'phone apple tech' }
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
                    : (item.keywords || '').includes(q) ? 3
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
            { section: { title: 'Photos' }, data: find(photos, query, 3) }
        ];
    };
})();
