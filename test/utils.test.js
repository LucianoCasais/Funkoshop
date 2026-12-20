const { test } = require('node:test');
const assert = require('node:assert/strict');
const { formatPrice, parsePrice } = require('../src/utils/price');
const { formatDate } = require('../src/utils/date');
const { text, integer, isEmail } = require('../src/utils/input');
const { readCustomer } = require('../src/utils/customer');

test('formatPrice muestra los centavos como precio argentino', () => {
    assert.equal(formatPrice(179999), '1.799,99');
    assert.equal(formatPrice(50), '0,50');
    assert.equal(formatPrice(123456789), '1.234.567,89');
});

test('parsePrice entiende las formas habituales de escribir un precio', () => {
    assert.equal(parsePrice('1.799,99'), 179999);
    assert.equal(parsePrice('1799,99'), 179999);
    assert.equal(parsePrice('1799.99'), 179999);
    assert.equal(parsePrice('1.799'), 179900);
    assert.equal(parsePrice('1.234.567,5'), 123456750);
});

test('parsePrice rechaza lo que no es un precio', () => {
    ['', 'abc', '-5', '1,799.99', '1.79.99', '12,345', '$ 100'].forEach((value) => {
        assert.equal(parsePrice(value), null, value);
    });
});

test('formatDate pasa de UTC a la hora argentina', () => {
    assert.match(formatDate('2026-12-21 01:30:00'), /^20\/12\/26, 10:30/);
});

test('text e integer toleran datos faltantes o repetidos', () => {
    assert.equal(text('  hola '), 'hola');
    assert.equal(text(undefined), '');
    assert.equal(text(['a', 'b']), '');
    assert.equal(integer('12'), 12);
    ['-1', '1.5', 'abc', '', undefined].forEach((value) => assert.equal(integer(value), null));
});

test('isEmail', () => {
    assert(isEmail('ana@correo.com'));
    ['ana', 'ana@', '@correo.com', 'ana@correo', 'a na@correo.com'].forEach((value) => assert(!isEmail(value), value));
});

test('readCustomer normaliza el código postal', () => {
    assert.equal(readCustomer({ postal_code: ' c1406abc ' }).customer.postal_code, 'C1406ABC');
});
