const formatter = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });

/* 179999 -> "1.799,99" */
const formatPrice = (cents) => formatter.format(cents / 100);

/* "1.799,99", "1799,99", "1799.99" o "1.799" -> centavos. Devuelve null si no es un precio válido */
const parsePrice = (text) => {
    let number;
    if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(text)) number = text.replaceAll('.', '').replace(',', '.');
    else if (/^\d+([.,]\d{1,2})?$/.test(text)) number = text.replace(',', '.');
    else return null;

    const cents = Math.round(Number(number) * 100);
    return Number.isSafeInteger(cents) ? cents : null;
};

module.exports = { formatPrice, parsePrice };
