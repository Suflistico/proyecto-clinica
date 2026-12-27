const dia = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const momento = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });

export const mostrarFecha = (fecha) => dia.format(new Date(`${fecha}T00:00:00Z`));
export const mostrarMomento = (instante) => momento.format(new Date(instante));
export const hoy = () => new Intl.DateTimeFormat('en-CA').format(new Date());
export const contar = (n, singular, plural) => `${n} ${n === 1 ? singular : plural}`;
