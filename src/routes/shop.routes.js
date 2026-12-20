const express = require('express');
const router = express.Router();
const shopControllers = require('../controllers/shop.controller');
const checkoutControllers = require('../controllers/checkout.controller');
const orderControllers = require('../controllers/order.controller');
const isLoggedIn = require('../middlewares/isLoggedIn');

router.get('/', shopControllers.shop);
router.get('/item/:id', shopControllers.itemID);
router.post('/item/:id/add', shopControllers.itemAdd);

/* CART ROUTES */
router.get('/cart', shopControllers.cart);
router.put('/cart/:id', shopControllers.cartUpdate);
router.delete('/cart/:id', shopControllers.cartDelete);

/* CHECKOUT ROUTES */
router.get('/checkout', checkoutControllers.checkout);
router.post('/checkout', checkoutControllers.checkoutSend);
router.get('/checkout/success', checkoutControllers.success);

/* ORDER ROUTES */
router.get('/orders', isLoggedIn, orderControllers.myOrders);
router.get('/orders/:id', isLoggedIn, orderControllers.myOrder);

module.exports = router;
