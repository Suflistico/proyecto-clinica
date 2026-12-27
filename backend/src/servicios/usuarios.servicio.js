import { protegerContrasena } from '../autenticacion/contrasena.js';
import * as usuarios from '../datos/usuarios.datos.js';
import { conflicto, esDuplicado } from '../errores/errores.js';

async function conCuenta({ contrasena, ...datos }, guardar) {
  try {
    return await guardar({ ...datos, hashContrasena: await protegerContrasena(contrasena) });
  } catch (error) {
    if (!esDuplicado(error, 'usuarios_nombre_usuario_key')) throw error;
    const mensaje = 'Ese nombre de usuario ya existe. Elige otro.';
    throw conflicto(mensaje, { nombreUsuario: mensaje });
  }
}

export const crearMedico = (datos) => conCuenta(datos, usuarios.crearMedico);
export const crearAdministrador = (datos) => conCuenta(datos, usuarios.crearAdministrador);
export const listarMedicos = () => usuarios.listarMedicos();
export const existeAdministrador = () => usuarios.existeAdministrador();
