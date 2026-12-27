import { borrarToken, entregarToken, leerToken } from '../autenticacion/cookie.js';
import * as servicio from '../servicios/accesos.servicio.js';
import { esquemaCredenciales, validar } from '../validaciones/esquemas.js';

const publico = ({ id, nombreUsuario, nombreCompleto, rol }) => ({ id, nombreUsuario, nombreCompleto, rol });

export async function ingresar(req, res) {
  const { token, usuario } = await servicio.ingresar(validar(esquemaCredenciales, req.body));
  await servicio.salir(leerToken(req));
  entregarToken(res, token);
  res.status(201).json(publico(usuario));
}

export const mostrar = (req, res) => res.json(publico(req.usuario));

export async function salir(req, res) {
  await servicio.salir(leerToken(req));
  borrarToken(res);
  res.status(204).end();
}
