const Order = require('../models/order.model');
const { text, integer } = require('../utils/input');

const notFound = (res) => res.status(404).render('error', {
    title: 'Pedido no encontrado',
    message: 'Ese pedido no existe.'
});

const findOrder = (req) => {
    const id = integer(req.params.id);
    return id === null ? undefined : Order.findById(id);
};

const orderControllers = {
    /* CLIENTE: solo ve sus propios pedidos */
    myOrders: (req, res) => res.render('shop/orders', { orders: Order.findByUser(req.user.id), statuses: Order.STATUSES }),

    myOrder: (req, res) => {
        const order = findOrder(req);
        if (!order || order.user_id !== req.user.id) return notFound(res);
        res.render('shop/order', { order, statuses: Order.STATUSES });
    },

    /* ADMIN */
    list: (req, res) => {
        const status = Object.hasOwn(Order.STATUSES, text(req.query.estado)) ? text(req.query.estado) : '';
        res.render('admin/orders', { orders: Order.find({ status }), status, statuses: Order.STATUSES });
    },

    detail: (req, res) => {
        const order = findOrder(req);
        if (!order) return notFound(res);
        res.render('admin/order', { order, statuses: Order.STATUSES, cancelled: Order.CANCELLED });
    },

    update: (req, res) => {
        const order = findOrder(req);
        if (!order) return notFound(res);
        if (Object.hasOwn(Order.STATUSES, text(req.body.status))) Order.setStatus(order.id, text(req.body.status));
        res.redirect(`/admin/orders/${order.id}`);
    }
}

module.exports = orderControllers;
