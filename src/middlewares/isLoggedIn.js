module.exports = (req, res, next) => {
    if (!req.user) return res.redirect('/admin/login?next=orders');
    next();
};
