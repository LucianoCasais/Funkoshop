const formatter = new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Argentina/Buenos_Aires'
});

/* SQLite guarda la fecha en UTC, por ejemplo "2026-12-20 15:30:00" */
const formatDate = (utc) => formatter.format(new Date(`${utc.replace(' ', 'T')}Z`));

module.exports = { formatDate };
