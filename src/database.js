const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const { categories, licenses, products } = require('./seed');

const dbPath = process.env.DB_PATH || path.join(__dirname, '../data/funkoshop.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new DatabaseSync(dbPath);

const transaction = (fn) => {
    db.exec('BEGIN IMMEDIATE');
    try {
        const result = fn();
        db.exec('COMMIT');
        return result;
    } catch (err) {
        db.exec('ROLLBACK');
        throw err;
    }
};

/* Los precios se guardan en centavos para no arrastrar errores de redondeo */
const schema = `
    CREATE TABLE categories (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE
    );
    CREATE TABLE licenses (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE
    );
    CREATE TABLE products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sku TEXT NOT NULL UNIQUE COLLATE NOCASE,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        category_id INTEGER NOT NULL REFERENCES categories(id),
        license_id INTEGER NOT NULL REFERENCES licenses(id),
        price INTEGER NOT NULL CHECK (price > 0),
        discount INTEGER NOT NULL DEFAULT 0 CHECK (discount BETWEEN 0 AND 99),
        final_price INTEGER GENERATED ALWAYS AS ((price * (100 - discount) + 50) / 100) STORED,
        stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
        fees INTEGER NOT NULL DEFAULT 0,
        is_new INTEGER NOT NULL DEFAULT 0,
        is_special INTEGER NOT NULL DEFAULT 0,
        image_front TEXT NOT NULL,
        image_back TEXT NOT NULL
    );
    CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        surname TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password TEXT NOT NULL,
        is_admin INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        total INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE order_items (
        order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
        name TEXT NOT NULL,
        price INTEGER NOT NULL,
        quantity INTEGER NOT NULL
    );
    CREATE TABLE sessions (
        sid TEXT PRIMARY KEY,
        data TEXT NOT NULL,
        expires INTEGER NOT NULL
    );
`;

const seed = () => {
    const addCategory = db.prepare('INSERT INTO categories (name, slug) VALUES (?, ?)');
    const addLicense = db.prepare('INSERT INTO licenses (name, slug) VALUES (?, ?)');
    const addProduct = db.prepare(`
        INSERT INTO products (sku, name, description, category_id, license_id, price, discount, stock, fees, is_new, is_special, image_front, image_back)
        VALUES (:sku, :name, :description,
            (SELECT id FROM categories WHERE slug = :category), (SELECT id FROM licenses WHERE slug = :license),
            :price, :discount, :stock, :fees, :is_new, :is_special, :image_front, :image_back)
    `);

    categories.forEach(({ name, slug }) => addCategory.run(name, slug));
    licenses.forEach(({ name, slug }) => addLicense.run(name, slug));
    products.forEach(({ image, ...product }) => addProduct.run({
        ...product,
        image_front: `/img/${image}-1.webp`,
        image_back: `/img/${image}-box.webp`
    }));
};

const addOrderDetails = `
    ALTER TABLE orders ADD COLUMN status TEXT NOT NULL DEFAULT 'pendiente';
    ALTER TABLE orders ADD COLUMN name TEXT NOT NULL DEFAULT '';
    ALTER TABLE orders ADD COLUMN surname TEXT NOT NULL DEFAULT '';
    ALTER TABLE orders ADD COLUMN email TEXT NOT NULL DEFAULT '';
    ALTER TABLE orders ADD COLUMN phone TEXT NOT NULL DEFAULT '';
    ALTER TABLE orders ADD COLUMN address TEXT NOT NULL DEFAULT '';
    ALTER TABLE orders ADD COLUMN city TEXT NOT NULL DEFAULT '';
    ALTER TABLE orders ADD COLUMN province TEXT NOT NULL DEFAULT '';
    ALTER TABLE orders ADD COLUMN postal_code TEXT NOT NULL DEFAULT '';
    ALTER TABLE orders ADD COLUMN notes TEXT NOT NULL DEFAULT '';
`;

/* Cambios de la base, en orden. user_version guarda cuántos se aplicaron: los nuevos se agregan siempre al final */
const migrations = [
    () => {
        db.exec(schema);
        seed();
    },
    () => db.exec(addOrderDetails)
];

const applied = db.prepare('PRAGMA user_version').get().user_version;
migrations.slice(applied).forEach((migrate, index) => transaction(() => {
    migrate();
    db.exec(`PRAGMA user_version = ${applied + index + 1}`);
}));

module.exports = { db, transaction };
