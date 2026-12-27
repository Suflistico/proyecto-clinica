import { mkdir, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { entorno } from '../src/config/entorno.js';
import { ejecutarPg } from './herramientas-pg.js';

try {
  await mkdir(entorno.carpetaRespaldos, { recursive: true, mode: 0o700 });
  const marca = new Date().toISOString().slice(0, 19).replaceAll(':', '-');
  const destino = join(entorno.carpetaRespaldos, `clinica_${marca}Z.dump`);
  // Se escribe con otro nombre hasta terminar: un respaldo interrumpido no parece uno bueno.
  await ejecutarPg('pg_dump', ['--format=custom', '--no-owner', '--no-privileges', `--file=${destino}.parcial`], entorno.urlBaseDeDatos);
  await rename(`${destino}.parcial`, destino);
  console.log(`Respaldo creado: ${destino}\nContiene datos clínicos sin cifrar: guárdalo solo en un disco cifrado.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
