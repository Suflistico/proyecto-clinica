import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';
import { RAIZ } from '../src/config/entorno.js';

const CARPETA = `${RAIZ}base_de_datos/migraciones`;

/** Aplica, en orden, las migraciones que falten. Devuelve los nombres aplicados. */
export async function migrar(url) {
  // macOS crea archivos "._nombre" en discos externos: no son migraciones.
  const archivos = (await readdir(CARPETA)).filter((a) => /^\d{3}_.+\.sql$/.test(a)).sort();
  const cliente = new pg.Client({ connectionString: url });
  await cliente.connect();
  try {
    await cliente.query('SELECT pg_advisory_lock(721001)');
    await cliente.query(`CREATE TABLE IF NOT EXISTS migraciones (
      nombre text PRIMARY KEY, aplicada_en timestamptz NOT NULL DEFAULT now())`);
    const hechas = new Set((await cliente.query('SELECT nombre FROM migraciones')).rows.map((f) => f.nombre));
    const pendientes = archivos.filter((a) => !hechas.has(a));
    for (const archivo of pendientes) {
      await cliente.query('BEGIN');
      try {
        await cliente.query(await readFile(`${CARPETA}/${archivo}`, 'utf8'));
        await cliente.query('INSERT INTO migraciones (nombre) VALUES ($1)', [archivo]);
        await cliente.query('COMMIT');
      } catch (error) {
        await cliente.query('ROLLBACK');
        throw new Error(`Falló la migración ${archivo}: ${error.message}`, { cause: error });
      }
    }
    return pendientes;
  } finally {
    await cliente.end();
  }
}
