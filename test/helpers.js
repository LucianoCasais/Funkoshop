/* Levanta la tienda para cada archivo de pruebas, con una base en memoria y una carpeta de fotos temporal */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { after } = require('node:test');

const uploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'funkoshop-'));
const ADMIN = { email: 'admin@prueba.com', password: 'clave-de-prueba' };

/* Se definen antes de cargar la app: tienen prioridad sobre el archivo .env */
process.env.DB_PATH = ':memory:';
process.env.UPLOADS_DIR = uploadsDir;
process.env.ADMIN_EMAIL = ADMIN.email;
process.env.ADMIN_PASSWORD = ADMIN.password;

const app = require('../app');

const server = app.listen(0); // 0: cualquier puerto libre
const ready = once(server, 'listening');

after(() => {
    server.close();
    server.closeAllConnections();
    fs.rmSync(uploadsDir, { recursive: true, force: true });
});

/* Un navegador mínimo: recuerda su cookie y no sigue las redirecciones, para poder comprobarlas */
const client = () => {
    let cookie;

    const request = async (method, url, body) => {
        await ready;
        const response = await fetch(`http://localhost:${server.address().port}${url}`, {
            method,
            redirect: 'manual',
            headers: cookie ? { cookie } : {},
            body: body && !(body instanceof FormData) ? new URLSearchParams(body) : body
        });
        const [setCookie] = response.headers.getSetCookie();
        if (setCookie) [cookie] = setCookie.split(';');
        return {
            status: response.status,
            location: response.headers.get('location'),
            type: response.headers.get('content-type') || '',
            setCookie,
            html: await response.text()
        };
    };

    /* PUT y DELETE se envían como lo hacen los formularios: POST con ?_method= */
    return {
        get: (url) => request('GET', url),
        post: (url, body) => request('POST', url, body),
        put: (url, body) => request('POST', `${url}?_method=PUT`, body),
        delete: (url) => request('POST', `${url}?_method=DELETE`)
    };
};

const ACCOUNT = {
    name: 'Ana',
    surname: 'Paz',
    email: 'ana@prueba.com',
    password1: 'secreta123',
    password2: 'secreta123',
    terms: 'terms'
};

const BUYER = {
    name: 'Ana',
    surname: 'Paz',
    email: 'ana@prueba.com',
    phone: '11 2345-6789',
    address: 'Av. Siempre Viva 742',
    city: 'Rosario',
    province: 'Santa Fe',
    postal_code: '2000',
    notes: ''
};

const adminClient = async () => {
    const admin = client();
    await admin.post('/admin/login', ADMIN);
    return admin;
};

const customerClient = async (email) => {
    const customer = client();
    await customer.post('/admin/register', { ...ACCOUNT, email });
    return customer;
};

/* Agrega un producto al carrito y confirma la compra con el total que muestra la página */
const buy = async (buyer, productId, quantity, data = {}) => {
    await buyer.post(`/shop/item/${productId}/add`, { quantity });
    const { html } = await buyer.get('/shop/checkout');
    const total = html.match(/name="total" value="(\d+)"/)[1];
    await buyer.post('/shop/checkout', { ...BUYER, ...data, total });
    const success = await buyer.get('/shop/checkout/success');
    return Number(success.html.match(/pedido N\.º (\d+)/)[1]);
};

/* Stock de un producto según su página; 0 si figura sin stock */
const stockOf = async (productId) => {
    const { html } = await client().get(`/shop/item/${productId}`);
    return Number(html.match(/data-max="(\d+)"/)?.[1] ?? 0);
};

const productIds = (html) => [...html.matchAll(/href="\/shop\/item\/(\d+)"/g)].map((match) => Number(match[1]));

module.exports = { ADMIN, ACCOUNT, BUYER, uploadsDir, client, adminClient, customerClient, buy, stockOf, productIds };
