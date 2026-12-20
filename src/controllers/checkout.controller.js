const Cart = require('../models/cart.model');
const Order = require('../models/order.model');
const { PROVINCES, MAX_LENGTH, MAX_NOTES, readCustomer } = require('../utils/customer');
const { text } = require('../utils/input');

const renderForm = (res, cart, values, errors = []) => res
    .status(errors.length ? 400 : 200)
    .render('shop/checkout', { cart, values, errors, provinces: PROVINCES, maxLength: MAX_LENGTH, maxNotes: MAX_NOTES });

const checkoutControllers = {
    checkout: (req, res) => {
        const cart = Cart.get(req.session);
        if (cart.adjusted) req.session.notice = Cart.CHANGED;
        if (cart.adjusted || !cart.lines.length) return res.redirect('/shop/cart');

        const { name, surname, email } = req.user || {};
        renderForm(res, cart, { name, surname, email });
    },

    checkoutSend: (req, res) => {
        const cart = Cart.get(req.session);
        if (!cart.lines.length) {
            if (cart.adjusted) req.session.notice = Cart.CHANGED;
            /* Con doble clic en "Confirmar", el segundo envío llega con el carrito ya vacío */
            return res.redirect(!cart.adjusted && req.session.lastOrder ? '/shop/checkout/success' : '/shop/cart');
        }

        const { customer, errors } = readCustomer(req.body);
        /* El total que vio el usuario tiene que seguir siendo el real */
        if (cart.adjusted || text(req.body.total) !== String(cart.total)) errors.unshift(Cart.CHANGED);
        if (errors.length) return renderForm(res, cart, customer, errors);

        const orderId = Order.create({ userId: req.user?.id, customer, lines: cart.lines, total: cart.total });
        if (orderId === null) return renderForm(res, Cart.get(req.session), customer, [Cart.CHANGED]);

        Cart.clear(req.session);
        req.session.lastOrder = { id: orderId, total: cart.total };
        res.redirect('/shop/checkout/success');
    },

    success: (req, res) => {
        if (!req.session.lastOrder) return res.redirect('/shop');
        res.render('shop/success', { order: req.session.lastOrder });
    }
}

module.exports = checkoutControllers;
