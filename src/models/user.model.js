const crypto = require('crypto');
const { db } = require('../database');

const hashPassword = (password) => {
    const salt = crypto.randomBytes(16);
    return `${salt.toString('hex')}:${crypto.scryptSync(password, salt, 64).toString('hex')}`;
};

const checkPassword = (password, stored) => {
    const [salt, hash] = stored.split(':').map((part) => Buffer.from(part, 'hex'));
    return crypto.timingSafeEqual(crypto.scryptSync(password, salt, 64), hash);
};

const User = {
    findById: (id) => db.prepare('SELECT id, name, surname, email, is_admin FROM users WHERE id = ?').get(id),

    emailExists: (email) => Boolean(db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)),

    create: ({ name, surname, email, password, isAdmin = false }) => Number(
        db.prepare('INSERT INTO users (name, surname, email, password, is_admin) VALUES (?, ?, ?, ?, ?)')
            .run(name, surname, email, hashPassword(password), isAdmin ? 1 : 0).lastInsertRowid
    ),

    /* Devuelve el usuario solo si el email y la contraseña coinciden */
    authenticate: (email, password) => {
        const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
        return user && checkPassword(password, user.password) ? user : null;
    },

    ensureAdmin: (email, password) => {
        if (!email || !password) {
            console.warn('Sin cuenta de administrador: completá ADMIN_EMAIL y ADMIN_PASSWORD en el archivo .env');
            return;
        }
        if (!User.emailExists(email)) {
            User.create({ name: 'Admin', surname: 'Funkoshop', email, password, isAdmin: true });
        }
    }
};

module.exports = User;
