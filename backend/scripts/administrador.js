import { crearAdministrador } from '../src/servicios/usuarios.servicio.js';
import { esquemaAdministrador, validar } from '../src/validaciones/esquemas.js';
import { preguntar, preguntarContrasena } from './consola.js';

/** Pide los datos hasta que sean válidos y crea la cuenta. */
export async function pedirAdministrador() {
  for (;;) {
    const nombreUsuario = await preguntar('Usuario del administrador', 'admin');
    const contrasena = await preguntarContrasena('Contraseña, mínimo 12 caracteres');
    if (contrasena !== (await preguntarContrasena('Repite la contraseña'))) {
      console.log('Las contraseñas no coinciden.\n');
      continue;
    }
    try {
      const creado = await crearAdministrador(validar(esquemaAdministrador, { nombreUsuario, contrasena }));
      console.log(`Administrador "${creado.nombreUsuario}" creado.`);
      return;
    } catch (error) {
      if (!error.campos) throw error;
      console.log(`${Object.values(error.campos).join('\n')}\n`);
    }
  }
}
