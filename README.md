# Funkoshop

[![Pruebas](https://github.com/LucianoCasais/Funkoshop/actions/workflows/tests.yml/badge.svg)](https://github.com/LucianoCasais/Funkoshop/actions/workflows/tests.yml)

Tienda de Funkos hecha con Node.js, Express, EJS y SQLite.

## Cómo levantarla

Necesitás Node.js 22.13 o superior (incluye SQLite: no hay que instalar ninguna base de datos).

1. `npm install`
2. Copiá `.env.example` como `.env` y completá `SESSION_SECRET` y `ADMIN_PASSWORD`.
3. `npm run dev` (se reinicia con cada cambio) o `npm start`.
4. Abrí http://localhost:4000

La primera vez se crea `data/funkoshop.db` con 13 productos de ejemplo y la cuenta de administrador del `.env`.
Para empezar de cero, detené el servidor y borrá ese archivo. También es la forma de cambiar la contraseña del administrador:
editar el `.env` después de creada la cuenta no la modifica.

## Pruebas

`npm test` levanta la tienda con una base en memoria y prueba compras, cuentas, permisos, pedidos y administración.
No toca tus datos ni tus fotos. GitHub las corre solo en cada cambio, con Node 22, 24 y 26.

## Páginas

| Ruta | Qué hace |
| --- | --- |
| `/` | Portada con colecciones y últimos lanzamientos |
| `/shop` | Catálogo con búsqueda, filtros, orden y paginación |
| `/shop/item/:id` | Detalle del producto |
| `/shop/cart` | Carrito |
| `/shop/checkout` | Datos del comprador y confirmación del pedido, con o sin cuenta (no cobra de verdad) |
| `/shop/orders` | "Mis compras": los pedidos de quien inició sesión |
| `/admin/login`, `/admin/register` | Ingreso y registro |
| `/admin` | Alta, edición y baja de productos (solo administradores) |
| `/admin/orders` | Pedidos: datos del comprador, cambio de estado y cancelación, que devuelve el stock (solo administradores) |
| `/contact`, `/about`, `/faqs` | En construcción |

## Estructura

- `app.js`: configura Express y arranca el servidor.
- `src/routes`: qué URL llama a qué controlador.
- `src/controllers`: la lógica de cada página.
- `src/models`: consultas a la base (productos, usuarios, pedidos) y el carrito, que vive en la sesión.
- `src/middlewares`: sesión, control de acceso y subida de imágenes.
- `src/views`: plantillas EJS. Lo que se repite está en `partials`.
- `src/database.js` y `src/seed.js`: tablas y datos iniciales. Los cambios en las tablas se agregan al final de `migrations` y se aplican solos al iniciar.
- `public`: CSS, imágenes y JavaScript del navegador.
- `test`: pruebas automáticas. `helpers.js` tiene lo que comparten.
