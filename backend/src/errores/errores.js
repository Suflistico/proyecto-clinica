/** Error previsto: su mensaje se puede mostrar tal cual a la persona. */
export class ErrorDeAplicacion extends Error {
  constructor(estado, codigo, mensaje, campos) {
    super(mensaje);
    this.estado = estado;
    this.codigo = codigo;
    this.campos = campos;
  }
}

export const datosInvalidos = (campos, mensaje = 'Revisa los campos marcados.') =>
  new ErrorDeAplicacion(400, 'DATOS_INVALIDOS', mensaje, campos);
export const sinAcceso = () =>
  new ErrorDeAplicacion(401, 'SIN_ACCESO', 'Tu acceso venció o no has ingresado. Ingresa nuevamente.');
export const credencialesIncorrectas = () =>
  new ErrorDeAplicacion(401, 'CREDENCIALES_INCORRECTAS', 'Usuario o contraseña incorrectos.');
export const noAutorizado = () =>
  new ErrorDeAplicacion(403, 'NO_AUTORIZADO', 'Tu cuenta no tiene permiso para esta operación.');
export const noEncontrado = (mensaje) => new ErrorDeAplicacion(404, 'NO_ENCONTRADO', mensaje);
export const conflicto = (mensaje, campos) => new ErrorDeAplicacion(409, 'CONFLICTO', mensaje, campos);

export const esDuplicado = (error, restriccion) => error.code === '23505' && error.constraint === restriccion;
