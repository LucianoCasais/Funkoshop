const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(__dirname, '../../public/img/uploads');
const UPLOADS_URL = '/img/uploads/';
const EXTENSIONS = { 'image/webp': '.webp', 'image/png': '.png', 'image/jpeg': '.jpg' };

const upload = multer({
    storage: multer.memoryStorage(), // Se escriben en disco recién cuando el formulario es válido
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        if (EXTENSIONS[file.mimetype]) return callback(null, true);
        callback(Object.assign(new Error('Las imágenes deben ser WEBP, PNG o JPG.'), { isUserError: true }));
    }
}).fields([{ name: 'image_front', maxCount: 1 }, { name: 'image_back', maxCount: 1 }]);

/* Los errores del usuario quedan en req.uploadError para mostrarlos en el formulario */
const uploadImages = (req, res, next) => upload(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') req.uploadError = 'Cada imagen puede pesar hasta 5 MB.';
    else if (err.isUserError) req.uploadError = err.message;
    else return next(err);
    next();
});

const saveImage = (file) => {
    const name = crypto.randomUUID() + EXTENSIONS[file.mimetype];
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    fs.writeFileSync(path.join(UPLOADS_DIR, name), file.buffer);
    return UPLOADS_URL + name;
};

/* Borra solo imágenes subidas desde el admin, nunca las originales del proyecto */
const deleteImage = (url) => {
    if (url.startsWith(UPLOADS_URL)) fs.rmSync(path.join(UPLOADS_DIR, path.basename(url)), { force: true });
};

module.exports = { UPLOADS_DIR, UPLOADS_URL, uploadImages, saveImage, deleteImage };
