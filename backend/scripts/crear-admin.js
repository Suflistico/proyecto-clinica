import { conectar, desconectar } from '../src/datos/conexion.js';
import { pedirAdministrador } from './administrador.js';

try {
  conectar();
  await pedirAdministrador();
} catch (error) {
  console.error(error.message || error.code);
  process.exitCode = 1;
} finally {
  await desconectar();
}
