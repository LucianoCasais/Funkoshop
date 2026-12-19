const Product = require('../models/product.model');

const underConstruction = (title) => (req, res) => res.render('construction', { title });

const mainControllers = {
    home: (req, res) => res.render('home', { products: Product.find({ isNew: true }, { limit: 6 }) }),
    contact: underConstruction('Contacto'),
    about: underConstruction('Nosotros'),
    faqs: underConstruction('Preguntas frecuentes')
}

module.exports = mainControllers;
