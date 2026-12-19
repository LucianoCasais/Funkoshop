const crypto = require('crypto');
const session = require('express-session');
const { db } = require('../database');

const ONE_DAY = 24 * 60 * 60 * 1000;

const expiration = (data) => (data.cookie.expires ? new Date(data.cookie.expires).getTime() : Date.now() + ONE_DAY);

const run = (action, callback = () => {}) => {
    let result;
    try {
        result = action();
    } catch (err) {
        return callback(err);
    }
    callback(null, result);
};

/* Guarda las sesiones en la base: el login y el carrito sobreviven al reinicio del servidor */
class SQLiteStore extends session.Store {
    get(sid, callback) {
        run(() => {
            const row = db.prepare('SELECT data FROM sessions WHERE sid = ? AND expires > ?').get(sid, Date.now());
            return row ? JSON.parse(row.data) : null;
        }, callback);
    }

    set(sid, data, callback) {
        run(() => {
            db.prepare('INSERT OR REPLACE INTO sessions (sid, data, expires) VALUES (?, ?, ?)')
                .run(sid, JSON.stringify(data), expiration(data));
        }, callback);
    }

    touch(sid, data, callback) {
        run(() => {
            db.prepare('UPDATE sessions SET expires = ? WHERE sid = ?').run(expiration(data), sid);
        }, callback);
    }

    destroy(sid, callback) {
        run(() => {
            db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid);
        }, callback);
    }
}

db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now());

module.exports = session({
    name: 'funkoshop.sid',
    secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
    store: new SQLiteStore(),
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax' }
});
