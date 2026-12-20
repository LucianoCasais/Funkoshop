const { test } = require('node:test');
const assert = require('node:assert/strict');
const { BUYER, client, adminClient, buy, stockOf } = require('./helpers');

const cartHtml = async (buyer) => (await buyer.get('/shop/cart')).html;

test('agregar, sumar, cambiar y quitar productos', async () => {
    const buyer = client();
    assert.equal((await buyer.post('/shop/item/10/add', { quantity: 2 })).location, '/shop/cart');
    await buyer.post('/shop/item/10/add', { quantity: 1 });
    assert((await cartHtml(buyer)).includes('5.399,97')); // 3 × 1.799,99

    await buyer.put('/shop/cart/10', { quantity: 2 });
    await buyer.post('/shop/item/1/add', { quantity: 1 });
    assert((await cartHtml(buyer)).includes('5.219,97')); // 2 × 1.799,99 + 1.619,99

    await buyer.delete('/shop/cart/1');
    const html = await cartHtml(buyer);
    assert(html.includes('BABY YODA') && !html.includes('LUKE SKYWALKER'));
});

test('no se puede agregar más que el stock', async () => {
    const buyer = client();
    await buyer.post('/shop/item/9/add', { quantity: 50 });
    const html = await cartHtml(buyer);
    assert(html.includes('Solo hay 10 unidades disponibles'));
    assert(html.includes('17.999,90'));
});

test('cada visitante tiene su propio carrito', async () => {
    const buyer = client();
    await buyer.post('/shop/item/9/add', { quantity: 1 });
    assert((await cartHtml(client())).includes('Tu carrito está vacío'));
});

test('comprar sin cuenta descuenta el stock y vacía el carrito', async () => {
    const buyer = client();
    const before = await stockOf(8);
    await buy(buyer, 8, 3);
    assert.equal(await stockOf(8), before - 3);
    assert((await cartHtml(buyer)).includes('Tu carrito está vacío'));
});

test('los datos inválidos no crean el pedido y se conserva lo escrito', async () => {
    const buyer = client();
    await buyer.post('/shop/item/7/add', { quantity: 1 });
    const before = await stockOf(7);

    const invalid = [
        { name: '' }, { surname: ' ' }, { email: 'x' }, { phone: '123' }, { phone: '----------' }, { address: '' },
        { city: '' }, { province: 'Narnia' }, { postal_code: '12' }, { address: 'x'.repeat(101) }, { notes: 'x'.repeat(501) }
    ];
    for (const data of invalid) {
        const { status, html } = await buyer.post('/shop/checkout', { ...BUYER, ...data, total: 179999 });
        assert.equal(status, 400, JSON.stringify(data));
        assert(html.includes('form__errors'), JSON.stringify(data));
    }
    const { html } = await buyer.post('/shop/checkout', { ...BUYER, name: '', total: 179999 });
    assert(html.includes('value="Av. Siempre Viva 742"') && html.includes('value="Santa Fe" selected'));
    assert.equal(await stockOf(7), before);
});

test('si el total cambió, hay que volver a confirmar', async () => {
    const buyer = client();
    await buyer.post('/shop/item/7/add', { quantity: 1 });
    const { status, html } = await buyer.post('/shop/checkout', { ...BUYER, total: 1 });
    assert.equal(status, 400);
    assert(html.includes('Actualizamos tu carrito'));
});

test('enviar dos veces el formulario no duplica el pedido', async () => {
    const buyer = client();
    const before = await stockOf(6);
    await buy(buyer, 6, 1);
    const again = await buyer.post('/shop/checkout', { ...BUYER, total: 179999 });
    assert.equal(again.location, '/shop/checkout/success');
    assert.equal(await stockOf(6), before - 1);
});

test('no se puede confirmar un carrito vacío', async () => {
    const buyer = client();
    assert.equal((await buyer.get('/shop/checkout')).location, '/shop/cart');
    assert.equal((await buyer.post('/shop/checkout', { ...BUYER, total: 0 })).location, '/shop/cart');
    assert.equal((await buyer.get('/shop/checkout/success')).location, '/shop');
});

test('dos personas no pueden comprar la última unidad', async () => {
    const [first, second] = [client(), client()];
    const stock = await stockOf(5);
    await first.post('/shop/item/5/add', { quantity: stock });
    await second.post('/shop/item/5/add', { quantity: stock });
    const total = String(179999 * stock);

    const results = await Promise.all([first, second].map((buyer) => buyer.post('/shop/checkout', { ...BUYER, total })));
    assert.equal(results.filter(({ location }) => location === '/shop/checkout/success').length, 1);
    assert.equal(await stockOf(5), 0);
    assert((await client().get('/shop/item/5')).html.includes('SIN STOCK'));
});

test('si se elimina un producto, sale del carrito con un aviso', async () => {
    const buyer = client();
    await buyer.post('/shop/item/13/add', { quantity: 1 });
    await (await adminClient()).delete('/admin/delete/13');
    const html = await cartHtml(buyer);
    assert(html.includes('Actualizamos tu carrito') && html.includes('Tu carrito está vacío'));
});
