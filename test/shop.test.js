const { test } = require('node:test');
const assert = require('node:assert/strict');
const { client, productIds } = require('./helpers');

const search = async (query) => productIds((await client().get(`/shop?${query}`)).html);

test('las páginas públicas responden', async () => {
    for (const url of ['/', '/home', '/contact', '/about', '/faqs', '/shop', '/shop/item/1', '/shop/cart']) {
        assert.equal((await client().get(url)).status, 200, url);
    }
});

test('lo que no existe da 404', async () => {
    for (const url of ['/nada', '/shop/item/999', '/shop/item/abc']) {
        assert.equal((await client().get(url)).status, 404, url);
    }
});

test('todos los enlaces e imágenes internos funcionan', async () => {
    const pending = ['/'];
    const visited = new Set();
    while (pending.length) {
        const url = pending.pop();
        if (visited.has(url)) continue;
        visited.add(url);

        const { status, type, html } = await client().get(url);
        assert.equal(status, 200, url);
        if (!type.includes('html')) continue;
        for (const [, link] of html.matchAll(/(?:href|src)="([^"]*)"/g)) {
            assert(link && link !== '#', `enlace vacío en ${url}`);
            if (link.startsWith('/')) pending.push(link.replaceAll('&amp;', '&'));
        }
    }
    assert(visited.size > 50);
});

test('el catálogo se divide en páginas sin repetir productos', async () => {
    const first = await search('page=1');
    const second = await search('page=2');
    assert.equal(first.length, 9);
    assert.equal(second.length, 4);
    assert.equal(new Set([...first, ...second]).size, 13);
});

test('una página fuera de rango muestra la más cercana', async () => {
    assert.deepEqual(await search('page=99'), await search('page=2'));
    assert.deepEqual(await search('page=-5'), await search('page=1'));
});

test('filtros', async () => {
    const expected = {
        'licencia=pokemon': 5,
        'categoria=remeras': 0,
        'buscar=yoda': 1,
        'buscar=STW001002': 1,
        'ofertas=1': 2,
        'especial=1': 2,
        'min=2000': 2,
        'max=1600': 1,
        'licencia=pokemon&ofertas=1': 1
    };
    for (const [query, count] of Object.entries(expected)) {
        assert.equal((await search(query)).length, count, query);
    }
});

test('el orden usa el precio con descuento', async () => {
    assert.equal((await search('ordenar=mas'))[0], 4); // Snape Patronus: $ 2.499,99
    assert.equal((await search('ordenar=menos'))[0], 2); // Vulpix: $ 1.529,99 con 15% de descuento
});

test('la búsqueda es segura', async () => {
    assert.equal((await search(`buscar=${encodeURIComponent("' OR 1=1 --")}`)).length, 0);
    assert.equal((await search(`buscar=${encodeURIComponent('%')}`)).length, 0);

    const { html } = await client().get(`/shop?buscar=${encodeURIComponent('"><script>alert(1)</script>')}`);
    assert(!html.includes('<script>alert(1)'));
});
