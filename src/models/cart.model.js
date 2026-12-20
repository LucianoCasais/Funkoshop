const Product = require('./product.model');

/* El carrito vive en la sesión como { idDeProducto: cantidad } */
const Cart = {
    CHANGED: 'Actualizamos tu carrito porque cambió el stock o el precio de algún producto. Revisalo antes de continuar.',

    /* Arma el carrito con los datos actuales. Si algo se borró o no alcanza el stock, lo corrige y avisa con "adjusted" */
    get: (session) => {
        const saved = session.cart || {};
        const lines = [];
        let adjusted = false;

        Object.entries(saved).forEach(([id, wanted]) => {
            const product = Product.findById(Number(id));
            const quantity = Math.min(wanted, product ? product.stock : 0);
            if (quantity !== wanted) adjusted = true;
            if (quantity > 0) lines.push({ product, quantity, total: product.final_price * quantity });
        });

        if (adjusted) session.cart = Object.fromEntries(lines.map(({ product, quantity }) => [product.id, quantity]));

        return {
            lines,
            adjusted,
            count: lines.reduce((sum, line) => sum + line.quantity, 0),
            total: lines.reduce((sum, line) => sum + line.total, 0)
        };
    },

    quantityOf: (session, id) => (session.cart || {})[id] || 0,

    set: (session, id, quantity) => {
        const cart = { ...session.cart };
        if (quantity > 0) cart[id] = quantity;
        else delete cart[id];
        session.cart = cart;
    },

    clear: (session) => { session.cart = {}; }
};

module.exports = Cart;
