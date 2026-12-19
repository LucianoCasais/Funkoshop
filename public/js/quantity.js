/* Selector de cantidad: sirve para el detalle del producto y para cada fila del carrito */
document.querySelectorAll('[data-quantity]').forEach((form) => {
    const input = form.querySelector('[name="quantity"]');
    const min = Number(input.dataset.min);
    const max = Number(input.dataset.max);

    const update = (value) => {
        input.value = Math.min(Math.max(value || min, min), max);
        if ('autosubmit' in form.dataset && input.value !== input.defaultValue) form.submit();
    };

    form.querySelectorAll('[data-step]').forEach((button) => {
        button.addEventListener('click', () => update((parseInt(input.value, 10) || 0) + Number(button.dataset.step)));
    });
    input.addEventListener('change', () => update(parseInt(input.value, 10)));
});
