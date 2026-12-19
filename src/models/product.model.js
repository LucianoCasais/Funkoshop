const { db } = require('../database');

const SELECT = `
    SELECT p.*, c.name AS category, c.slug AS category_slug, l.name AS license, l.slug AS license_slug
    FROM products p
    JOIN categories c ON c.id = p.category_id
    JOIN licenses l ON l.id = p.license_id
`;

const ORDERS = {
    mas: 'p.final_price DESC, p.id DESC',
    menos: 'p.final_price ASC, p.id DESC',
    reciente: 'p.id DESC'
};

const COLUMNS = [
    'sku', 'name', 'description', 'category_id', 'license_id', 'price', 'discount',
    'stock', 'fees', 'is_new', 'is_special', 'image_front', 'image_back'
];

const pick = (product) => Object.fromEntries(COLUMNS.map((column) => [column, product[column]]));

const buildWhere = ({ search, category, license, min, max, isNew, onSale, isSpecial }) => {
    const conditions = [];
    const params = [];
    const add = (condition, ...values) => {
        conditions.push(condition);
        params.push(...values);
    };

    if (search) {
        const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
        add(`(p.name LIKE ? ESCAPE '\\' OR p.sku LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\' OR l.name LIKE ? ESCAPE '\\')`,
            pattern, pattern, pattern, pattern);
    }
    if (category) add('c.slug = ?', category);
    if (license) add('l.slug = ?', license);
    if (min != null) add('p.final_price >= ?', min);
    if (max != null) add('p.final_price <= ?', max);
    if (isNew) add('p.is_new = 1');
    if (onSale) add('p.discount > 0');
    if (isSpecial) add('p.is_special = 1');

    return { where: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '', params };
};

const Product = {
    find: (filters = {}, { order, limit = -1, offset = 0 } = {}) => {
        const { where, params } = buildWhere(filters);
        return db.prepare(`${SELECT} ${where} ORDER BY ${ORDERS[order] || ORDERS.reciente} LIMIT ? OFFSET ?`)
            .all(...params, limit, offset);
    },

    count: (filters = {}) => {
        const { where, params } = buildWhere(filters);
        return db.prepare(`
            SELECT COUNT(*) AS total FROM products p
            JOIN categories c ON c.id = p.category_id
            JOIN licenses l ON l.id = p.license_id ${where}
        `).get(...params).total;
    },

    findById: (id) => db.prepare(`${SELECT} WHERE p.id = ?`).get(id),

    /* Primero los de la misma licencia y después el resto */
    findRelated: (product, limit) => db.prepare(`
        ${SELECT} WHERE p.id <> ? ORDER BY (p.license_id = ?) DESC, p.id DESC LIMIT ?
    `).all(product.id, product.license_id, limit),

    skuExists: (sku, exceptId = 0) => Boolean(
        db.prepare('SELECT 1 FROM products WHERE sku = ? AND id <> ?').get(sku, exceptId)
    ),

    create: (product) => db.prepare(`
        INSERT INTO products (${COLUMNS.join(', ')}) VALUES (${COLUMNS.map((column) => `:${column}`).join(', ')})
    `).run(pick(product)),

    update: (id, product) => db.prepare(`
        UPDATE products SET ${COLUMNS.map((column) => `${column} = :${column}`).join(', ')} WHERE id = :id
    `).run({ ...pick(product), id }),

    delete: (id) => db.prepare('DELETE FROM products WHERE id = ?').run(id),

    categories: () => db.prepare('SELECT * FROM categories ORDER BY id').all(),
    licenses: () => db.prepare('SELECT * FROM licenses ORDER BY id').all()
};

module.exports = Product;
