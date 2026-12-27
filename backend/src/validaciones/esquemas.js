import { z } from 'zod';
import { normalizarRut } from '../../../compartido/rut.js';
import { entorno } from '../config/entorno.js';
import { datosInvalidos } from '../errores/errores.js';

export const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: entorno.zonaHoraria }).format(new Date());

const texto = (mensaje) => z.string({ error: mensaje }).trim();
// PostgreSQL no admite el carácter nulo dentro de un texto.
const sinNulos = (esquema) => esquema.refine((v) => !v.includes('\0'), 'Contiene caracteres no permitidos.');
const nombreCompleto = sinNulos(
  texto('Escribe el nombre completo.').min(3, 'Escribe el nombre completo.').max(150, 'Usa como máximo 150 caracteres.'),
);
const nota = sinNulos(z.string({ error: 'Debe ser un texto.' }).trim().max(20000, 'Usa como máximo 20.000 caracteres.'));

const fecha = z.string({ error: 'Indica la fecha de atención.' })
  .refine((v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && esFechaReal(v), 'Indica una fecha válida.')
  .refine((v) => v >= '1900-01-01', 'Indica una fecha válida.')
  .refine((v) => v <= hoy(), 'La fecha de atención no puede ser futura.');

function esFechaReal(valor) {
  const f = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(f.getTime()) && f.toISOString().startsWith(valor);
}

export const esquemaCredenciales = z.object({
  nombreUsuario: texto('Escribe tu usuario.').min(1, 'Escribe tu usuario.').max(100).toLowerCase(),
  contrasena: z.string({ error: 'Escribe tu contraseña.' }).min(1, 'Escribe tu contraseña.').max(200),
});

const cuenta = {
  nombreUsuario: texto('Escribe un nombre de usuario.').toLowerCase()
    .regex(/^[a-z0-9._-]{3,40}$/, 'Usa de 3 a 40 letras sin tilde, números, puntos o guiones.'),
  contrasena: z.string({ error: 'Escribe una contraseña.' })
    .min(12, 'Usa al menos 12 caracteres.').max(128, 'Usa como máximo 128 caracteres.'),
};
const contrasenaDistinta = [
  (d) => !d.contrasena.toLowerCase().includes(d.nombreUsuario),
  { path: ['contrasena'], message: 'La contraseña no puede contener el nombre de usuario.' },
];

export const esquemaAdministrador = z.object(cuenta).refine(...contrasenaDistinta);
export const esquemaMedico = z.object({ nombreCompleto, ...cuenta }).refine(...contrasenaDistinta);

export const esquemaPaciente = z.object({
  nombreCompleto,
  rut: texto('Escribe el RUT.').min(1, 'Escribe el RUT.').transform((valor, contexto) => {
    const rut = normalizarRut(valor);
    if (rut) return rut;
    contexto.addIssue({ code: 'custom', message: 'El RUT no es válido. Revisa los números y el dígito verificador.' });
    return z.NEVER;
  }),
  telefono: texto('Escribe el teléfono.').transform((v) => v.replace(/[\s()-]/g, ''))
    .pipe(z.string().regex(/^\+?\d{8,15}$/, 'Escribe un teléfono válido, por ejemplo +56 9 1234 5678.')),
});

const contenidoSesion = {
  fechaAtencion: fecha,
  evaluacion: nota.min(1, 'Escribe la evaluación.'),
  observaciones: nota.default(''),
  evolucion: nota.default(''),
  progresos: nota.default(''),
  informacionAdicional: nota.default(''),
};
export const esquemaSesion = z.object(contenidoSesion);
// Al editar se exigen todos los campos: omitir uno no debe borrar su contenido.
export const esquemaEdicionSesion = z.object({
  ...contenidoSesion,
  observaciones: nota, evolucion: nota, progresos: nota, informacionAdicional: nota,
  version: z.number({ error: 'Falta la versión que se está editando.' }).int().positive(),
});

export const esquemaBusqueda = z.object({
  buscar: sinNulos(z.string().trim().max(100)).default(''),
  pagina: z.coerce.number().int().min(1).max(100000).default(1),
});

export function validar(esquema, datos) {
  const resultado = esquema.safeParse(datos ?? {});
  if (resultado.success) return resultado.data;
  const campos = {};
  for (const { path, message } of resultado.error.issues) campos[path[0] ?? 'general'] ??= message;
  throw datosInvalidos(campos);
}

export function validarId(valor) {
  if (!z.guid().safeParse(valor).success) throw datosInvalidos(undefined, 'El identificador no es válido.');
  return valor;
}
