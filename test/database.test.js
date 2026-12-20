const { after, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'funkoshop-'));
const databasePath = require.resolve('../src/database');
const opened = [];

/* Carga src/database.js como si el servidor arrancara con ese archivo */
const start = (file) => {
    process.env.DB_PATH = file;
    delete require.cache[databasePath];
    const { db } = require(databasePath);
    opened.push(db);
    return db;
};

const version = (db) => db.prepare('PRAGMA user_version').get().user_version;
const count = (db, table) => db.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get().total;

after(() => {
    opened.forEach((db) => db.close());
    fs.rmSync(folder, { recursive: true, force: true });
});

test('la base nueva trae los productos de ejemplo, que se cargan una sola vez', () => {
    const file = path.join(folder, 'nueva.db');
    const db = start(file);
    assert.equal(count(db, 'products'), 13);

    db.exec('DELETE FROM products');
    assert.equal(count(start(file), 'products'), 0); // Al reiniciar no reaparecen
});

test('una base de la primera versión se actualiza sin perder pedidos', () => {
    const file = path.join(folder, 'vieja.db');
    const old = new DatabaseSync(file);
    old.exec(`
        CREATE TABLE orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            total INTEGER NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        INSERT INTO orders (total) VALUES (359998);
        PRAGMA user_version = 1;
    `);
    old.close();

    const db = start(file);
    const order = db.prepare('SELECT * FROM orders').get();
    assert.equal(order.total, 359998);
    assert.equal(order.status, 'pendiente');
    assert.equal(order.address, '');

    const updated = version(db);
    assert(updated > 1);
    assert.equal(version(start(file)), updated); // La segunda vez no hay nada que aplicar
});
