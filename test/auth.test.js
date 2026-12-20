const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ADMIN, ACCOUNT, client, adminClient, customerClient } = require('./helpers');

test('registrarse inicia la sesión y conserva el carrito', async () => {
    const visitor = client();
    await visitor.post('/shop/item/3/add', { quantity: 1 });
    assert.equal((await visitor.post('/admin/register', ACCOUNT)).location, '/');
    assert((await visitor.get('/')).html.includes('MIS COMPRAS'));
    assert((await visitor.get('/shop/cart')).html.includes('DRAGONITE'));
});

test('el registro valida los datos', async () => {
    const invalid = [
        { name: '' }, { surname: '' }, { email: 'x' }, { terms: '' },
        { password2: 'otra-clave' }, { password1: 'corta', password2: 'corta' }
    ];
    for (const data of invalid) {
        const { status } = await client().post('/admin/register', { ...ACCOUNT, email: 'nuevo@prueba.com', ...data });
        assert.equal(status, 400, JSON.stringify(data));
    }
});

test('no se puede repetir un email, ni cambiando mayúsculas', async () => {
    await customerClient('repetido@prueba.com');
    const { status, html } = await client().post('/admin/register', { ...ACCOUNT, email: 'REPETIDO@prueba.com' });
    assert.equal(status, 400);
    assert(html.includes('Ya existe una cuenta'));
});

test('ingresar con datos incorrectos', async () => {
    assert.equal((await client().post('/admin/login', { ...ADMIN, password: 'mala' })).status, 401);
    assert.equal((await client().post('/admin/login', { email: 'nadie@prueba.com', password: 'mala' })).status, 401);
    assert.equal((await client().post('/admin/login', {})).status, 401);
});

test('"Recordarme" hace que la cookie dure más que el navegador', async () => {
    const remembered = await client().post('/admin/login', { ...ADMIN, remember: 'recordarme' });
    const normal = await client().post('/admin/login', ADMIN);
    assert.match(remembered.setCookie, /Expires=/);
    assert.doesNotMatch(normal.setCookie, /Expires=/);
    assert.match(normal.setCookie, /HttpOnly/);
});

test('la sesión cambia de id al ingresar', async () => {
    const visitor = client();
    const { setCookie: before } = await visitor.post('/shop/item/1/add', { quantity: 1 });
    const { setCookie: after } = await visitor.post('/admin/login', ADMIN);
    assert(before && after);
    assert.notEqual(before.split(';')[0], after.split(';')[0]);
});

test('salir cierra la sesión', async () => {
    const admin = await adminClient();
    assert.equal((await admin.get('/admin')).status, 200);
    await admin.get('/admin/logout');
    assert.equal((await admin.get('/admin')).location, '/admin/login');
});

test('después de ingresar vuelve solo a destinos conocidos', async () => {
    const login = async (next) => (await client().post('/admin/login', { ...ADMIN, next })).location;
    assert.equal(await login('orders'), '/shop/orders');
    assert.equal(await login('checkout'), '/shop/checkout');
    assert.equal(await login('https://otro-sitio.com'), '/admin');
    assert.equal(await login('constructor'), '/admin');
});

const ADMIN_ROUTES = [
    ['get', '/admin'], ['get', '/admin/create'], ['post', '/admin/create'], ['get', '/admin/edit/1'], ['put', '/admin/edit/1'],
    ['delete', '/admin/delete/1'], ['get', '/admin/orders'], ['get', '/admin/orders/1'], ['put', '/admin/orders/1']
];

test('la administración está cerrada para visitantes y clientes', async () => {
    const visitor = client();
    const customer = await customerClient('cliente@prueba.com');
    for (const [method, url] of ADMIN_ROUTES) {
        assert.equal((await visitor[method](url)).location, '/admin/login', `visitante: ${method} ${url}`);
        assert.equal((await customer[method](url)).status, 403, `cliente: ${method} ${url}`);
    }
    assert.equal((await client().get('/shop/item/1')).status, 200); // Nadie lo borró
});
