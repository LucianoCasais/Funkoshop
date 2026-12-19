/* Pide confirmación antes de enviar los formularios marcados (por ejemplo, eliminar) */
document.querySelectorAll('[data-confirm]').forEach((form) => {
    form.addEventListener('submit', (event) => {
        if (!confirm(form.dataset.confirm)) event.preventDefault();
    });
});
