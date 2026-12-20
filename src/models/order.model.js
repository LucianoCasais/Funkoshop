const { db, transaction } = require('../database');

const CANCELLED = 'cancelado';
const STATUSES = { pendiente: 'Pendiente', enviado: 'Enviado', entregado: 'Entregado', [CANCELLED]: 'Cancelado' };

const CUSTOMER_FIELDS = ['name', 'surname', 'email', 'phone', 'address', 'city', 'province', 'postal_code', 'notes'];

const SELECT = `
    SELECT o.*, (SELECT SUM(quantity) FROM order_items WHERE order_id = o.id) AS units
    FROM orders o
`;

const Order = {
    STATUSES,
    CANCELLED,

    /* Descuenta el stock y guarda el pedido, todo o nada. Devuelve null si algún producto ya no alcanza */
    create: ({ userId, customer, lines, total }) => {
        const outOfStock = new Error('Sin stock');
        try {
            return transaction(() => {
                const takeStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?');
                const addItem = db.prepare('INSERT INTO order_items (order_id, product_id, name, price, quantity) VALUES (?, ?, ?, ?, ?)');
                const orderId = Number(db.prepare(`
                    INSERT INTO orders (user_id, total, ${CUSTOMER_FIELDS.join(', ')})
                    VALUES (?, ?, ${CUSTOMER_FIELDS.map(() => '?').join(', ')})
                `).run(userId ?? null, total, ...CUSTOMER_FIELDS.map((field) => customer[field])).lastInsertRowid);

                lines.forEach(({ product, quantity }) => {
                    if (takeStock.run(quantity, product.id, quantity).changes !== 1) throw outOfStock;
                    addItem.run(orderId, product.id, product.name, product.final_price, quantity);
                });
                return orderId;
            });
        } catch (err) {
            if (err === outOfStock) return null;
            throw err;
        }
    },

    find: ({ status } = {}) => (status
        ? db.prepare(`${SELECT} WHERE o.status = ? ORDER BY o.id DESC`).all(status)
        : db.prepare(`${SELECT} ORDER BY o.id DESC`).all()),

    findByUser: (userId) => db.prepare(`${SELECT} WHERE o.user_id = ? ORDER BY o.id DESC`).all(userId),

    /* El nombre y el precio son los del momento de la compra. La foto, si el producto todavía existe */
    findById: (id) => {
        const order = db.prepare(`${SELECT} WHERE o.id = ?`).get(id);
        if (!order) return undefined;
        order.items = db.prepare(`
            SELECT i.*, p.image_front FROM order_items i
            LEFT JOIN products p ON p.id = i.product_id
            WHERE i.order_id = ?
        `).all(id);
        return order;
    },

    /* Cancelar devuelve los productos al stock y es definitivo. Devuelve false si el pedido ya estaba cancelado */
    setStatus: (id, status) => transaction(() => {
        const { changes } = db.prepare('UPDATE orders SET status = ? WHERE id = ? AND status <> ?').run(status, id, CANCELLED);
        if (changes !== 1) return false;

        if (status === CANCELLED) {
            const returnStock = db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
            db.prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ? AND product_id IS NOT NULL').all(id)
                .forEach((item) => returnStock.run(item.quantity, item.product_id));
        }
        return true;
    })
};

module.exports = Order;
