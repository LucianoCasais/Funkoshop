const User = require('../models/user.model');
const { text, isEmail } = require('../utils/input');

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

/* Genera un id de sesión nuevo al ingresar (evita el robo por fijación de sesión) y conserva el carrito */
const startSession = (req, res, next, { userId, remember, redirectTo }) => {
    const { cart } = req.session;
    req.session.regenerate((err) => {
        if (err) return next(err);
        req.session.userId = userId;
        if (cart) req.session.cart = cart;
        if (remember) req.session.cookie.maxAge = THIRTY_DAYS;
        res.redirect(redirectTo);
    });
};

const homeFor = (user) => (user.is_admin ? '/admin' : '/');

/* Adónde volver después de ingresar (?next=checkout). Solo destinos conocidos, para no redirigir a otros sitios */
const DESTINATIONS = { checkout: '/shop/checkout', orders: '/shop/orders' };
const readNext = (value) => (Object.hasOwn(DESTINATIONS, text(value)) ? text(value) : '');

const authControllers = {
    login: (req, res) => {
        const next = readNext(req.query.next);
        if (req.user) return res.redirect(DESTINATIONS[next] || homeFor(req.user));
        res.render('admin/login', { email: '', error: null, next });
    },

    loginSend: (req, res, next) => {
        const email = text(req.body.email);
        const destination = readNext(req.body.next);
        const password = typeof req.body.password === 'string' ? req.body.password : '';
        const user = User.authenticate(email, password);
        if (!user) {
            return res.status(401).render('admin/login', { email, error: 'El email o la contraseña no son correctos.', next: destination });
        }
        startSession(req, res, next, {
            userId: user.id,
            remember: req.body.remember,
            redirectTo: DESTINATIONS[destination] || homeFor(user)
        });
    },

    register: (req, res) => {
        const next = readNext(req.query.next);
        if (req.user) return res.redirect(DESTINATIONS[next] || homeFor(req.user));
        res.render('admin/register', { values: {}, errors: [], next });
    },

    registerSend: (req, res, next) => {
        const values = { name: text(req.body.name), surname: text(req.body.surname), email: text(req.body.email) };
        const { password1, password2, terms } = req.body;
        const destination = readNext(req.body.next);

        const errors = [];
        if (!values.name || !values.surname) errors.push('Completá tu nombre y apellido.');
        if (!isEmail(values.email)) errors.push('Ingresá un email válido.');
        else if (User.emailExists(values.email)) errors.push('Ya existe una cuenta con ese email.');
        if (typeof password1 !== 'string' || password1.length < 8) errors.push('La contraseña debe tener al menos 8 caracteres.');
        else if (password1 !== password2) errors.push('Las contraseñas no coinciden.');
        if (!terms) errors.push('Tenés que aceptar los términos y condiciones.');
        if (errors.length) return res.status(400).render('admin/register', { values, errors, next: destination });

        const userId = User.create({ ...values, password: password1 });
        startSession(req, res, next, { userId, redirectTo: DESTINATIONS[destination] || '/' });
    },

    logout: (req, res, next) => req.session.destroy((err) => (err ? next(err) : res.redirect('/')))
}

module.exports = authControllers;
