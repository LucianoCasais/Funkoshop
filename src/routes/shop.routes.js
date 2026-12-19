const express = require('express');
const router = express.Router();
const shopControllers = require('../controllers/shop.controller');

router.get('/', shopControllers.shop);
router.get('/item/:id', shopControllers.itemID);
router.post('/item/:id/add', shopControllers.itemAdd);
router.get('/cart', shopControllers.cart);
router.post('/cart', shopControllers.cartCheckout);
router.put('/cart/:id', shopControllers.cartUpdate);
router.delete('/cart/:id', shopControllers.cartDelete);
router.get('/checkout', shopControllers.checkout);

module.exports = router;
