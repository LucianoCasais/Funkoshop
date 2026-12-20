const { before, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { uploadsDir, client, adminClient, productIds } = require('./helpers');

const image = [fs.readFileSync(path.join(__dirname, '../public/img/star-wars/luke-1.webp')), 'image/webp'];
const uploads = () => fs.readdirSync(uploadsDir);

const productForm = (fields = {}, files = {}) => {
    const form = new FormData();
    const values = {
        category: 2, license: 1, name: 'Remera <b>Yoda</b>', description: 'Algodón', sku: 'rem001',
        price: '2.500,50', stock: 3, discount: 10, fees: 6, is_new: 1, ...fields
    };
    Object.entries(values).forEach(([name, value]) => form.set(name, value));
    Object.entries(files).forEach(([name, [content, type]]) => form.set(name, new Blob([content], { type }), '../../foto.html'));
    return form;
};

let admin;
before(async () => { admin = await adminClient(); });

test('crear un producto valida todos los campos y no deja fotos sueltas', async () => {
    const invalid = [
        [{}, {}],
        [{ name: '' }, { image_front: image }],
        [{ price: 'abc' }, { image_front: image }],
        [{ price: '0' }, { image_front: image }],
        [{ sku: 'stw001001' }, { image_front: image }], // Ya existe en mayúsculas
        [{ category: 99 }, { image_front: image }],
        [{ stock: -1 }, { image_front: image }],
        [{ discount: 100 }, { image_front: image }],
        [{ fees: 5 }, { image_front: image }],
        [{}, { image_front: ['<script>alert(1)</script>', 'text/html'] }],
        [{}, { image_front: [Buffer.alloc(6 * 1024 * 1024), 'image/png'] }]
    ];
    for (const [fields, files] of invalid) {
        const { status, html } = await admin.post('/admin/create', productForm(fields, files));
        assert.equal(status, 400, JSON.stringify(fields));
        assert(html.includes('form__errors'));
        assert(!html.includes('<b>Yoda'));
    }
    assert.deepEqual(uploads(), []);
});

test('crear, editar y eliminar un producto', async () => {
    const created = await admin.post('/admin/create', productForm({}, { image_front: image }));
    assert.equal(created.location, '/admin');
    assert.equal(uploads().length, 1);
    assert.match(uploads()[0], /^[\w-]+\.webp$/); // Nunca se usa el nombre que manda el navegador

    const { html } = await client().get('/shop?categoria=remeras');
    const [id] = productIds(html);
    assert(html.includes('2.250,45') && html.includes('10% OFF'));
    const [photo] = html.match(/\/img\/uploads\/[\w.-]+/);
    assert.equal((await client().get(photo)).type, 'image/webp');

    const { html: edit } = await admin.get(`/admin/edit/${id}`);
    assert(edit.includes('value="REM001"') && edit.includes('value="2.500,50"'));

    /* Sin foto nueva se conserva la anterior */
    await admin.put(`/admin/edit/${id}`, productForm({ price: '1999.99', discount: '' }));
    assert((await client().get(`/shop/item/${id}`)).html.includes('1.999,99'));
    assert(photo.endsWith(uploads()[0]));

    /* Con foto nueva se borra la anterior */
    await admin.put(`/admin/edit/${id}`, productForm({}, { image_front: image }));
    assert.equal(uploads().length, 1);
    assert(!photo.endsWith(uploads()[0]));

    assert.equal((await admin.delete(`/admin/delete/${id}`)).location, '/admin');
    assert.deepEqual(uploads(), []);
    assert.equal((await client().get(`/shop/item/${id}`)).status, 404);
});

test('eliminar un producto de ejemplo no borra su foto original', async () => {
    await admin.delete('/admin/delete/10');
    assert.equal((await client().get('/img/star-wars/baby-yoda-1.webp')).status, 200);
});

test('buscar en el listado', async () => {
    const { html } = await admin.get('/admin?buscar=PKM001005');
    assert(html.includes('VULPIX') && !html.includes('PIKACHU'));
});

test('editar o eliminar algo que no existe da 404', async () => {
    assert.equal((await admin.get('/admin/edit/999')).status, 404);
    assert.equal((await admin.put('/admin/edit/999', productForm())).status, 404);
    assert.equal((await admin.delete('/admin/delete/999')).status, 404);
});
