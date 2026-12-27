import { ErrorDeAplicacion, noEncontrado } from './errores.js';

const SIN_CONEXION = new Set(['ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'ETIMEDOUT', '57P01', '57P03', '53300']);

export const rutaInexistente = (_req, _res, siguiente) => siguiente(noEncontrado('Esa dirección no existe.'));

// Express reconoce al manejador de errores por sus cuatro parámetros.
// eslint-disable-next-line no-unused-vars
export function manejarErrores(error, req, res, _siguiente) {
  if (error instanceof ErrorDeAplicacion) {
    return responder(res, error.estado, error.codigo, error.message, error.campos);
  }
  if (error.type === 'entity.parse.failed') {
    return responder(res, 400, 'DATOS_INVALIDOS', 'La solicitud no se pudo leer.');
  }
  if (error.type === 'entity.too.large') {
    return responder(res, 413, 'DATOS_INVALIDOS', 'El contenido es demasiado extenso.');
  }
  // Se registra lo mínimo: el "detail" de PostgreSQL puede incluir datos de pacientes.
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.route?.path ?? 'ruta desconocida'}`, error.code ?? '', pila(error));
  if (SIN_CONEXION.has(error.code) || /connection timeout|Connection terminated/i.test(error.message)) {
    return responder(res, 503, 'BASE_DE_DATOS', 'No hay conexión con la base de datos. Intenta en unos minutos.');
  }
  return responder(res, 500, 'ERROR_INTERNO', 'Ocurrió un problema en el servidor. Intenta nuevamente.');
}

const pila = (error) => (error.stack ?? '').split('\n').filter((l) => l.trim().startsWith('at ')).slice(0, 6).join('\n');
const responder = (res, estado, codigo, mensaje, campos) =>
  res.status(estado).json({ error: { codigo, mensaje, ...(campos && { campos }) } });
