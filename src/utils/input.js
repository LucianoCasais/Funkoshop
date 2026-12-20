/* Los datos que llegan del navegador pueden faltar o repetirse (?a=1&a=2): acá se normalizan */
const text = (value) => (typeof value === 'string' ? value.trim() : '');

/* Entero positivo o cero; null si no lo es */
const integer = (value) => (/^\d{1,9}$/.test(text(value)) ? Number(value) : null);

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

module.exports = { text, integer, isEmail };
