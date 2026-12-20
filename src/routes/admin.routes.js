const express = require('express');
const router = express.Router();
const adminControllers = require('../controllers/admin.controller')
const orderControllers = require('../controllers/order.controller')
const authControllers = require('../controllers/auth.controller')
const isAdmin = require('../middlewares/isAdmin');
const { uploadImages } = require('../middlewares/upload');

/* ADMIN ROUTES */
router.get('/', isAdmin, adminControllers.admin);
router.get('/create', isAdmin, adminControllers.create);
router.post('/create', isAdmin, uploadImages, adminControllers.createSend);
router.get('/edit/:id', isAdmin, adminControllers.edit);
router.put('/edit/:id', isAdmin, uploadImages, adminControllers.editSend);
router.delete('/delete/:id', isAdmin, adminControllers.delete);

/* ORDER ROUTES */
router.get('/orders', isAdmin, orderControllers.list);
router.get('/orders/:id', isAdmin, orderControllers.detail);
router.put('/orders/:id', isAdmin, orderControllers.update);

/* AUTH ROUTES */
router.get('/login', authControllers.login);
router.post('/login', authControllers.loginSend);
router.get('/register', authControllers.register);
router.post('/register', authControllers.registerSend);
router.get('/logout', authControllers.logout);

module.exports = router;
