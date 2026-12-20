const { before, test } = require('node:test');
const assert = require('node:assert/strict');
const { client, adminClient, customerClient, buy, stockOf } = require('./helpers');

let admin;
before(async () => { admin = await adminClient(); });

test('"Mis compras" pide ingresar', async () => {
    assert.equal((await client().get('/shop/orders')).location, '/admin/login?next=orders');
    assert.equal((await client().get('/shop/orders/1')).location, '/admin/login?next=orders');
});

test('el cliente ve su pedido con los datos de entrega', async () => {
    const customer = await customerClient('compra@prueba.com');
    assert((await customer.get('/shop/orders')).html.includes('Todavía no hiciste ninguna compra'));

    const id = await buy(customer, 2, 2, { address: 'Calle <b>123</b>', notes: 'Timbre roto' });
    const { html: list } = await customer.get('/shop/orders');
    assert(list.includes(`N.º ${id}`) && list.includes('Pendiente') && list.includes('3.059,98'));

    const { html: detail } = await customer.get(`/shop/orders/${id}`);
    ['VULPIX', 'Rosario', 'Santa Fe', 'Timbre roto'].forEach((value) => assert(detail.includes(value), value));
    assert(!detail.includes('<b>123</b>'));
    assert(!detail.includes('order__actions')); // El cliente no cambia el estado
});

test('nadie ve los pedidos de otra persona', async () => {
    const owner = await customerClient('titular@prueba.com');
    const other = await customerClient('curioso@prueba.com');
    const id = await buy(owner, 3, 1);
    const guestId = await buy(client(), 3, 1);

    assert.equal((await other.get(`/shop/orders/${id}`)).status, 404);
    assert.equal((await other.get(`/shop/orders/${guestId}`)).status, 404);
    assert(!(await other.get('/shop/orders')).html.includes(`N.º ${id}`));
});

test('el administrador filtra los pedidos y cambia su estado', async () => {
    const customer = await customerClient('estado@prueba.com');
    const id = await buy(customer, 4, 1);
    assert((await admin.get('/admin/orders')).html.includes(`N.º ${id}<`));

    await admin.put(`/admin/orders/${id}`, { status: 'enviado' });
    assert((await admin.get('/admin/orders?estado=enviado')).html.includes(`N.º ${id}<`));
    assert(!(await admin.get('/admin/orders?estado=pendiente')).html.includes(`N.º ${id}<`));
    assert((await customer.get('/shop/orders')).html.includes('Enviado'));

    await admin.put(`/admin/orders/${id}`, { status: 'inventado' });
    assert((await customer.get('/shop/orders')).html.includes('Enviado'));
});

test('cancelar devuelve el stock una sola vez y es definitivo', async () => {
    const before = await stockOf(6);
    const id = await buy(client(), 6, 3);
    assert.equal(await stockOf(6), before - 3);

    await admin.put(`/admin/orders/${id}`, { status: 'cancelado' });
    await admin.put(`/admin/orders/${id}`, { status: 'cancelado' });
    await admin.put(`/admin/orders/${id}`, { status: 'enviado' });
    assert.equal(await stockOf(6), before);
    assert((await admin.get(`/admin/orders/${id}`)).html.includes('Pedido cancelado'));
});

test('el pedido conserva el precio y el nombre aunque el producto se elimine', async () => {
    const id = await buy(client(), 12, 1);
    await admin.delete('/admin/delete/12');
    const { status, html } = await admin.get(`/admin/orders/${id}`);
    assert.equal(status, 200);
    assert(html.includes('PIDGEOTTO') && html.includes('1.799,99'));
    await admin.put(`/admin/orders/${id}`, { status: 'cancelado' });
    assert((await admin.get(`/admin/orders/${id}`)).html.includes('Cancelado'));
});

test('un pedido que no existe da 404', async () => {
    assert.equal((await admin.get('/admin/orders/999')).status, 404);
    assert.equal((await admin.put('/admin/orders/999', { status: 'enviado' })).status, 404);
});
