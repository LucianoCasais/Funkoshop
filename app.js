const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) process.loadEnvFile(envPath);

const express = require('express');
const methodOverride = require('method-override');
const session = require('./src/middlewares/session');
const locals = require('./src/middlewares/locals');
const mainRoutes = require('./src/routes/main.routes');
const shopRoutes = require('./src/routes/shop.routes');
const adminRoutes = require('./src/routes/admin.routes');
const User = require('./src/models/user.model');
const { UPLOADS_DIR, UPLOADS_URL } = require('./src/middlewares/upload');

const app = express();
const PORT = process.env.PORT || 4000;

User.ensureAdmin(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'src/views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use(UPLOADS_URL, express.static(UPLOADS_DIR));
app.use(express.urlencoded({ extended: false }));
app.use(methodOverride('_method')); // Los formularios HTML solo envían GET y POST: ?_method=PUT / DELETE
app.use(session);
app.use(locals);

app.use('/', mainRoutes);
app.use('/shop', shopRoutes);
app.use('/admin', adminRoutes);

app.use((req, res) => {
    res.status(404).render('error', { title: 'Página no encontrada', message: 'La página que buscás no existe.' });
});

app.use((err, req, res, next) => {
    console.error(err);
    if (res.headersSent) return next(err);
    res.status(500).render('error', { title: 'Ocurrió un error', message: 'Algo salió mal. Probá de nuevo en unos minutos.' });
});

/* Las pruebas importan la app sin ocupar el puerto */
if (require.main === module) {
    app.listen(PORT, () => console.log(`Servidor corriendo en http://localhost:${PORT}`));
}

module.exports = app;
