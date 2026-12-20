const { text, isEmail } = require('./input');

const PROVINCES = [
    'Buenos Aires', 'Ciudad Autónoma de Buenos Aires', 'Catamarca', 'Chaco', 'Chubut', 'Córdoba', 'Corrientes',
    'Entre Ríos', 'Formosa', 'Jujuy', 'La Pampa', 'La Rioja', 'Mendoza', 'Misiones', 'Neuquén', 'Río Negro', 'Salta',
    'San Juan', 'San Luis', 'Santa Cruz', 'Santa Fe', 'Santiago del Estero', 'Tierra del Fuego', 'Tucumán'
];

const MAX_LENGTH = 100;
const MAX_NOTES = 500;

/* Lee y valida los datos de contacto y entrega del formulario de compra */
const readCustomer = (body) => {
    const customer = {
        name: text(body.name),
        surname: text(body.surname),
        email: text(body.email),
        phone: text(body.phone),
        address: text(body.address),
        city: text(body.city),
        province: text(body.province),
        postal_code: text(body.postal_code).toUpperCase(),
        notes: text(body.notes)
    };
    const { notes, ...required } = customer;

    const errors = [];
    if (!customer.name || !customer.surname) errors.push('Completá tu nombre y apellido.');
    if (!isEmail(customer.email)) errors.push('Ingresá un email válido.');
    if (!/^[\d\s()+-]{8,25}$/.test(customer.phone) || customer.phone.replace(/\D/g, '').length < 8) {
        errors.push('Ingresá un teléfono válido, con código de área.');
    }
    if (!customer.address) errors.push('Completá la dirección de entrega.');
    if (!customer.city) errors.push('Completá la ciudad.');
    if (!PROVINCES.includes(customer.province)) errors.push('Elegí una provincia.');
    if (!/^(\d{4}|[A-Z]\d{4}[A-Z]{3})$/.test(customer.postal_code)) errors.push('Ingresá un código postal válido. Ejemplo: 1406 o C1406ABC');
    if (Object.values(required).some((value) => value.length > MAX_LENGTH)) errors.push(`Cada dato puede tener hasta ${MAX_LENGTH} caracteres.`);
    if (notes.length > MAX_NOTES) errors.push(`Las indicaciones pueden tener hasta ${MAX_NOTES} caracteres.`);

    return { customer, errors };
};

module.exports = { PROVINCES, MAX_LENGTH, MAX_NOTES, readCustomer };
