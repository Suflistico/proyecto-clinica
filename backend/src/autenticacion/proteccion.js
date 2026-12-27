import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { obtenerUsuario } from '../servicios/accesos.servicio.js';
import { ErrorDeAplicacion, noAutorizado, sinAcceso } from '../errores/errores.js';
import { leerToken } from './cookie.js';

/** Exige un acceso vigente y deja al usuario en req.usuario. */
export async function exigirAcceso(req, _res, siguiente) {
  const usuario = await obtenerUsuario(leerToken(req));
  if (!usuario) throw sinAcceso();
  req.usuario = usuario;
  siguiente();
}

export const exigirRol = (rol) => (req, _res, siguiente) => {
  if (req.usuario?.rol !== rol) throw noAutorizado();
  siguiente();
};

/** Otro sitio web no puede enviar esta cabecera sin permiso, así que no puede actuar en nombre del usuario. */
export function exigirOrigenPropio(req, _res, siguiente) {
  if (!['GET', 'HEAD'].includes(req.method) && req.get('X-Solicitud') !== 'gestion-clinica') throw noAutorizado();
  siguiente();
}

const limite = (limit, keyGenerator) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    keyGenerator,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, siguiente) =>
      siguiente(new ErrorDeAplicacion(429, 'DEMASIADOS_INTENTOS', 'Demasiados intentos fallidos. Espera 15 minutos.')),
  });

export const crearLimitesDeIngreso = () => [
  limite(50, (req) => ipKeyGenerator(req.ip)),
  limite(8, (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.nombreUsuario ?? '').trim().toLowerCase().slice(0, 40)}`),
];
