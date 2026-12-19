/* Datos iniciales: se cargan solo la primera vez, cuando se crea la base */
const categories = [
    { name: 'Funkos', slug: 'funkos' },
    { name: 'Remeras', slug: 'remeras' },
    { name: 'Llaveros', slug: 'llaveros' }
];

const licenses = [
    { name: 'STAR WARS', slug: 'star-wars' },
    { name: 'POKEMON', slug: 'pokemon' },
    { name: 'HARRY POTTER', slug: 'harry-potter' }
];

const funko = (sku, name, license, image, description, extra = {}) => ({
    sku, name, license, image, description,
    category: 'funkos',
    price: 179999,
    discount: 0,
    stock: 10,
    fees: 3,
    is_new: 0,
    is_special: 0,
    ...extra
});

/* Los últimos de la lista son los más recientes */
const products = [
    funko('STW001004', 'LUKE SKYWALKER', 'star-wars', 'star-wars/luke', 'Figura coleccionable de Luke Skywalker - Star Wars Saga.', { discount: 10 }),
    funko('PKM001005', 'VULPIX', 'pokemon', 'pokemon/vulpix', 'Figura coleccionable de Vulpix - Pokemon.', { discount: 15 }),
    funko('PKM001004', 'DRAGONITE', 'pokemon', 'pokemon/dragonite', 'Figura coleccionable de Dragonite - Pokemon.', { price: 229999, fees: 6 }),
    funko('HPT001004', 'SNAPE PATRONUS', 'harry-potter', 'harry-potter/snape-patronus', 'Figura coleccionable de Severus Snape con su Patronus - Harry Potter Saga.', { price: 249999, fees: 6, is_special: 1 }),
    funko('HPT001003', 'HERMIONE GRANGER', 'harry-potter', 'harry-potter/hermione', 'Figura coleccionable de Hermione Granger - Harry Potter Saga.', { is_new: 1 }),
    funko('PKM001003', 'PIKACHU', 'pokemon', 'pokemon/pikachu', 'Figura coleccionable de Pikachu - Pokemon.', { is_new: 1 }),
    funko('STW001002', 'BOBA FETT FIGHTER', 'star-wars', 'star-wars/bobbafeth', 'Figura coleccionable de Boba Fett - Star Wars Saga.', { is_new: 1 }),
    funko('HPT001002', 'HARRY POTTER', 'harry-potter', 'harry-potter/harry', 'Figura coleccionable de Harry Potter - Harry Potter Saga.', { is_new: 1 }),
    funko('PKM001002', 'CHARMANDER', 'pokemon', 'pokemon/charmander', 'Figura coleccionable de Charmander - Pokemon.', { is_new: 1 }),
    funko('STW001001', 'BABY YODA BLUEBALL', 'star-wars', 'star-wars/baby-yoda', 'Figura coleccionable de Baby Yoda (Grogu) - The Mandalorian Saga, edición limitada.', { is_new: 1, is_special: 1 }),
    funko('HPT001001', 'LUNA LOVEGOOD LION MASK', 'harry-potter', 'harry-potter/luna', 'Figura coleccionable de Luna Lovegood con máscara de león - Harry Potter Saga.', { is_new: 1 }),
    funko('PKM001001', 'PIDGEOTTO', 'pokemon', 'pokemon/pidgeotto', 'Figura coleccionable de Pidgeotto - Pokemon.', { is_new: 1 }),
    funko('STW001003', 'STORMTROOPER LIGHTSABER', 'star-wars', 'star-wars/trooper', 'Figura coleccionable de un Stormtrooper con sable de luz - Star Wars Saga.', { is_new: 1 })
];

module.exports = { categories, licenses, products };
