const Product = require('../models/product.model');
const Cart = require('../models/cart.model');
const Order = require('../models/order.model');
const { text, integer } = require('../utils/input');

const PER_PAGE = 9;
const FILTERS = ['categoria', 'licencia', 'buscar', 'ordenar', 'min', 'max', 'nuevos', 'ofertas', 'especial'];
const CART_CHANGED = 'Actualizamos tu carrito porque cambió el stock o el precio de algún producto. Revisalo antes de continuar.';

const toCents = (value) => (integer(value) === null ? null : integer(value) * 100);

const notFound = (res) => res.status(404).render('error', {
    title: 'Producto no encontrado',
    message: 'Ese producto no existe o ya no está disponible.'
});

const findProduct = (req) => {
    const id = integer(req.params.id);
    return id === null ? undefined : Product.findById(id);
};

const shopControllers = {
    shop: (req, res) => {
        const query = Object.fromEntries(FILTERS.map((name) => [name, text(req.query[name])]));
        const filters = {
            search: query.buscar,
            category: query.categoria,
            license: query.licencia,
            min: toCents(query.min),
            max: toCents(query.max),
            isNew: query.nuevos,
            onSale: query.ofertas,
            isSpecial: query.especial
        };

        const pages = Math.max(1, Math.ceil(Product.count(filters) / PER_PAGE));
        const page = Math.min(Math.max(integer(req.query.page) || 1, 1), pages);
        const activeFilters = Object.entries(query).filter(([, value]) => value);

        res.render('shop/shop', {
            products: Product.find(filters, { order: query.ordenar, limit: PER_PAGE, offset: (page - 1) * PER_PAGE }),
            query,
            page,
            pages,
            hasFilters: activeFilters.length > 0,
            pageUrl: (number) => `/shop?${new URLSearchParams([...activeFilters, ['page', number]])}`
        });
    },

    itemID: (req, res) => {
        const product = findProduct(req);
        if (!product) return notFound(res);
        res.render('shop/item', { product, related: Product.findRelated(product, 6) });
    },

    itemAdd: (req, res) => {
        const product = findProduct(req);
        if (!product) return notFound(res);

        const wanted = Cart.quantityOf(req.session, product.id) + Math.max(integer(req.body.quantity) ?? 1, 1);
        if (wanted > product.stock) req.session.notice = `Solo hay ${product.stock} unidades disponibles de ${product.name}.`;
        Cart.set(req.session, product.id, Math.min(wanted, product.stock));
        res.redirect('/shop/cart');
    },

    cart: (req, res) => {
        const cart = Cart.get(req.session);
        const notice = req.session.notice || (cart.adjusted ? CART_CHANGED : null);
        delete req.session.notice;
        res.render('shop/cart', { cart, notice });
    },

    cartUpdate: (req, res) => {
        const product = findProduct(req);
        const quantity = integer(req.body.quantity);
        if (product && quantity !== null) {
            if (quantity > product.stock) req.session.notice = `Solo hay ${product.stock} unidades disponibles de ${product.name}.`;
            Cart.set(req.session, product.id, Math.min(quantity, product.stock));
        }
        res.redirect('/shop/cart');
    },

    cartDelete: (req, res) => {
        Cart.set(req.session, integer(req.params.id), 0);
        res.redirect('/shop/cart');
    },

    cartCheckout: (req, res) => {
        const cart = Cart.get(req.session);
        if (!cart.lines.length && !cart.adjusted) return res.redirect('/shop/cart');

        /* El total que vio el usuario tiene que seguir siendo el real */
        const sameTotal = !cart.adjusted && text(req.body.total) === String(cart.total);
        const orderId = sameTotal ? Order.create({ userId: req.user?.id, lines: cart.lines, total: cart.total }) : null;
        if (orderId === null) {
            req.session.notice = CART_CHANGED;
            return res.redirect('/shop/cart');
        }

        Cart.clear(req.session);
        req.session.lastOrder = { id: orderId, total: cart.total };
        res.redirect('/shop/checkout');
    },

    checkout: (req, res) => {
        if (!req.session.lastOrder) return res.redirect('/shop');
        res.render('shop/checkout', { order: req.session.lastOrder });
    }
}

module.exports = shopControllers;
