import { createHash, randomBytes } from 'node:crypto';
import { protegerContrasena, verificarContrasena } from '../autenticacion/contrasena.js';
import { entorno } from '../config/entorno.js';
import * as accesos from '../datos/accesos.datos.js';
import * as usuarios from '../datos/usuarios.datos.js';
import { credencialesIncorrectas } from '../errores/errores.js';

const resumir = (token) => createHash('sha256').update(token).digest('hex');
let hashDeRelleno;

export async function ingresar({ nombreUsuario, contrasena }) {
  const usuario = await usuarios.buscarPorNombre(nombreUsuario);
  // Con un usuario inexistente se hace el mismo trabajo, para que el tiempo de respuesta no lo delate.
  hashDeRelleno ??= protegerContrasena(randomBytes(16).toString('hex'));
  const correcta = await verificarContrasena(contrasena, usuario?.hashContrasena ?? (await hashDeRelleno));
  if (!usuario || !correcta || !usuario.activo) throw credencialesIncorrectas();

  await accesos.eliminarVencidos(entorno);
  const token = randomBytes(32).toString('base64url');
  await accesos.crear(resumir(token), usuario.id);
  return { token, usuario: await obtenerUsuario(token) };
}

export const obtenerUsuario = async (token) => (token ? accesos.renovar(resumir(token), entorno) : null);

export async function salir(token) {
  if (token) await accesos.eliminar(resumir(token));
}
