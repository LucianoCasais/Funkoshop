const Product = require('../models/product.model');
const { saveImage, deleteImage } = require('../middlewares/upload');
const { formatPrice, parsePrice } = require('../utils/price');
const { text, integer } = require('../utils/input');

const FEES = [0, 3, 6, 9, 12, 18];

const notFound = (res) => res.status(404).render('error', {
    title: 'Producto no encontrado',
    message: 'Ese producto no existe o ya fue eliminado.'
});

const findProduct = (req) => {
    const id = integer(req.params.id);
    return id === null ? undefined : Product.findById(id);
};

const renderForm = (res, view, values, { product, errors = [] } = {}) => res
    .status(errors.length ? 400 : 200)
    .render(view, {
        values,
        errors,
        product,
        fees: FEES,
        categories: Product.categories(),
        licenses: Product.licenses()
    });

/* Valida el formulario. "current" es el producto que se está editando, si hay uno */
const readForm = (req, current) => {
    const { body } = req;
    const files = req.files || {};
    const front = files.image_front?.[0];
    const back = files.image_back?.[0];

    const product = {
        category_id: integer(body.category),
        license_id: integer(body.license),
        name: text(body.name),
        description: text(body.description),
        sku: text(body.sku).toUpperCase(),
        price: parsePrice(text(body.price)),
        stock: integer(body.stock),
        discount: text(body.discount) === '' ? 0 : integer(body.discount),
        fees: integer(body.fees),
        is_new: body.is_new ? 1 : 0,
        is_special: body.is_special ? 1 : 0
    };

    const errors = [];
    if (!Product.categories().some(({ id }) => id === product.category_id)) errors.push('Elegí una categoría.');
    if (!Product.licenses().some(({ id }) => id === product.license_id)) errors.push('Elegí una licencia.');
    if (!product.name) errors.push('Completá el nombre del producto.');
    if (!product.sku) errors.push('Completá el SKU.');
    else if (Product.skuExists(product.sku, current?.id)) errors.push(`Ya existe un producto con el SKU ${product.sku}.`);
    if (!product.price) errors.push('El precio debe ser mayor a 0. Ejemplo: 1.799,99');
    if (product.stock === null) errors.push('El stock debe ser un número entero, 0 o más.');
    if (product.discount === null || product.discount > 99) errors.push('El descuento debe ser un porcentaje entre 0 y 99.');
    if (!FEES.includes(product.fees)) errors.push('Elegí una cantidad de cuotas.');
    if (req.uploadError) errors.push(req.uploadError);
    else if (!front && !current) errors.push('Subí la imagen del frente.');

    const values = { ...product, price: text(body.price), stock: text(body.stock), discount: text(body.discount) };
    return { product, values, errors, front, back };
};

const adminControllers = {
    admin: (req, res) => {
        const search = text(req.query.buscar);
        res.render('admin/admin', { products: Product.find({ search }), search });
    },

    create: (req, res) => renderForm(res, 'admin/create', { fees: 0 }),

    createSend: (req, res) => {
        const { product, values, errors, front, back } = readForm(req);
        if (errors.length) return renderForm(res, 'admin/create', values, { errors });

        product.image_front = saveImage(front);
        product.image_back = back ? saveImage(back) : product.image_front;
        Product.create(product);
        res.redirect('/admin');
    },

    edit: (req, res) => {
        const product = findProduct(req);
        if (!product) return notFound(res);
        renderForm(res, 'admin/edit', { ...product, price: formatPrice(product.price) }, { product });
    },

    editSend: (req, res) => {
        const current = findProduct(req);
        if (!current) return notFound(res);

        const { product, values, errors, front, back } = readForm(req, current);
        if (errors.length) return renderForm(res, 'admin/edit', values, { product: current, errors });

        product.image_front = front ? saveImage(front) : current.image_front;
        if (back) product.image_back = saveImage(back);
        else product.image_back = current.image_back === current.image_front ? product.image_front : current.image_back;
        Product.update(current.id, product);

        const inUse = [product.image_front, product.image_back];
        [current.image_front, current.image_back].filter((url) => !inUse.includes(url)).forEach(deleteImage);
        res.redirect('/admin');
    },

    delete: (req, res) => {
        const product = findProduct(req);
        if (!product) return notFound(res);
        Product.delete(product.id);
        [product.image_front, product.image_back].forEach(deleteImage);
        res.redirect('/admin');
    }
}

module.exports = adminControllers;
