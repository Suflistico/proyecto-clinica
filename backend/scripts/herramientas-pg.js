import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { entorno } from '../src/config/entorno.js';

/** Ejecuta pg_dump o pg_restore. La contraseña viaja por el entorno, no como argumento visible. */
export function ejecutarPg(programa, argumentos, url) {
  const { hostname, port, username, password, pathname } = new URL(url);
  const env = {
    ...process.env, PGHOST: hostname, PGPORT: port || '5432', PGUSER: decodeURIComponent(username),
    PGPASSWORD: decodeURIComponent(password), PGDATABASE: decodeURIComponent(pathname.slice(1)),
  };
  return new Promise((resolver, rechazar) => {
    const proceso = spawn(join(entorno.carpetaPg, programa), argumentos, { env, stdio: 'inherit' });
    proceso.on('error', (error) => rechazar(new Error(error.code === 'ENOENT'
      ? `No se encontró ${programa}. Indica su carpeta en PG_BIN dentro de configuracion/.env.` : error.message)));
    proceso.on('exit', (codigo) => (codigo === 0 ? resolver() : rechazar(new Error(`${programa} terminó con errores.`))));
  });
}
