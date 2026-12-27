import { entorno } from '../src/config/entorno.js';
import { migrar } from './migraciones.js';

try {
  if (!entorno.urlBaseDeDatos) throw new Error('Falta DATABASE_URL. Ejecuta "npm run preparar" primero.');
  const aplicadas = await migrar(entorno.urlBaseDeDatos);
  console.log(aplicadas.length ? `Migraciones aplicadas:\n  ${aplicadas.join('\n  ')}` : 'La base de datos ya está al día.');
} catch (error) {
  console.error(error.message || error.code);
  process.exitCode = 1;
}
