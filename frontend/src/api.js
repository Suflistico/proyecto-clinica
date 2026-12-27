let alVencer = () => {};
export const avisarAlVencer = (funcion) => { alVencer = funcion; };

export class ErrorDeApi extends Error {
  constructor(estado, { codigo, mensaje, campos } = {}) {
    super(mensaje || 'El servidor no respondió como se esperaba. Intenta nuevamente.');
    this.estado = estado;
    this.codigo = codigo;
    this.campos = campos ?? {};
  }
}

export async function api(ruta, { metodo = 'GET', datos } = {}) {
  let respuesta;
  try {
    respuesta = await fetch(`/api${ruta}`, {
      method: metodo,
      credentials: 'same-origin',
      headers: { 'X-Solicitud': 'gestion-clinica', ...(datos && { 'Content-Type': 'application/json' }) },
      body: datos && JSON.stringify(datos),
    });
  } catch {
    throw new ErrorDeApi(0, { mensaje: 'No hay conexión con el servidor. Revisa la red e intenta nuevamente.' });
  }
  if (respuesta.status === 204) return null;
  const cuerpo = await respuesta.json().catch(() => ({}));
  if (respuesta.ok) return cuerpo;
  if (cuerpo.error?.codigo === 'SIN_ACCESO') alVencer();
  throw new ErrorDeApi(respuesta.status, cuerpo.error);
}
