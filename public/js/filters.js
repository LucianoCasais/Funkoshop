const form = document.querySelector('#filters');
const min = document.querySelector('#min');
const max = document.querySelector('#max');

/* Deja el campo vacío si no es un número entero válido */
const normalize = (input) => {
    const value = parseInt(input.value, 10);
    input.value = value >= 0 ? value : '';
};

[min, max].forEach((input) => input.addEventListener('change', () => {
    normalize(input);
    if (min.value && max.value && Number(max.value) < Number(min.value)) max.value = '';
}));

/* El orden y las casillas se aplican al instante; los textos, con Enter o el botón */
form.querySelectorAll('select, input[type="checkbox"]').forEach((input) => {
    input.addEventListener('change', () => form.requestSubmit());
});

/* No manda los campos vacíos, para que la URL quede limpia */
form.addEventListener('formdata', ({ formData }) => {
    [...formData].forEach(([name, value]) => {
        if (!value) formData.delete(name);
    });
});
