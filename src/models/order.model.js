const { db, transaction } = require('../database');

const Order = {
    /* Descuenta el stock y guarda el pedido, todo o nada. Devuelve null si algún producto ya no alcanza */
    create: ({ userId, lines, total }) => {
        const outOfStock = new Error('Sin stock');
        try {
            return transaction(() => {
                const takeStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?');
                const addItem = db.prepare('INSERT INTO order_items (order_id, product_id, name, price, quantity) VALUES (?, ?, ?, ?, ?)');
                const orderId = Number(
                    db.prepare('INSERT INTO orders (user_id, total) VALUES (?, ?)').run(userId ?? null, total).lastInsertRowid
                );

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
    }
};

module.exports = Order;
