const User = require('../models/user.model');
const { formatPrice } = require('../utils/price');

/* Variables disponibles en todas las vistas */
module.exports = (req, res, next) => {
    req.user = req.session.userId ? User.findById(req.session.userId) : undefined;
    res.locals.user = req.user;
    res.locals.formatPrice = formatPrice;
    next();
};
