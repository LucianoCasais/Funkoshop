/* Botones que abren y cierran otro elemento (menú y filtros en celulares): aria-controls indica cuál */
document.querySelectorAll('[data-toggle]').forEach((button) => {
    const target = document.getElementById(button.getAttribute('aria-controls'));
    button.addEventListener('click', () => {
        const isOpen = target.classList.toggle('is-open');
        button.setAttribute('aria-expanded', isOpen);
    });
});
