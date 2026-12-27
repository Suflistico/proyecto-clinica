// Restaura un respaldo en una base VACÍA. Nunca escribe sobre una base que ya tenga tablas.
import pg from 'pg';
import { entorno } from '../src/config/entorno.js';
import { ejecutarPg } from './herramientas-pg.js';

const [archivo, base] = process.argv.slice(2);
try {
  if (!archivo || !base) throw new Error('Uso: npm run restaurar -- respaldos/archivo.dump nombre_base_vacia');
  const url = new URL(entorno.urlBaseDeDatos);
  url.pathname = `/${encodeURIComponent(base)}`;
  const cliente = new pg.Client({ connectionString: url.href });
  try {
    await cliente.connect();
  } catch (error) {
    throw new Error(error.code === '3D000' ? `La base "${base}" no existe. Créala vacía, con clinica_app como dueño.` : error.message);
  }
  const tablas = await cliente.query(`SELECT count(*)::int AS n FROM pg_tables WHERE schemaname = 'public'`);
  await cliente.end();
  if (tablas.rows[0].n) throw new Error(`La base "${base}" no está vacía. No se modificó nada.`);
  await ejecutarPg('pg_restore', ['--no-owner', '--no-privileges', '--single-transaction', '--exit-on-error', `--dbname=${base}`, archivo], url.href);
  console.log(`Respaldo restaurado en "${base}". Para usarlo, cambia DATABASE_URL en configuracion/.env.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
