module.exports = (req, res, next) => {
    if (!req.user) return res.redirect('/admin/login');
    if (!req.user.is_admin) {
        return res.status(403).render('error', { title: 'Acceso restringido', message: 'Esta sección es solo para administradores.' });
    }
    next();
};
