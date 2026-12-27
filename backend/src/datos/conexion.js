import pg from 'pg';
import { entorno } from '../config/entorno.js';

// Las columnas "date" se manejan como texto AAAA-MM-DD para que la zona horaria no mueva el día.
pg.types.setTypeParser(pg.types.builtins.DATE, (valor) => valor);

let reserva;

export function conectar(url = entorno.urlBaseDeDatos) {
  if (!url) throw new Error('Falta DATABASE_URL. Ejecuta "npm run preparar" primero.');
  reserva = new pg.Pool({ connectionString: url, max: 10, connectionTimeoutMillis: 5000 });
  // Sin este manejador, una caída de PostgreSQL detendría el servidor.
  reserva.on('error', (error) => console.error('Conexión con PostgreSQL perdida:', error.code ?? error.message));
  return reserva;
}

export async function desconectar() {
  await reserva?.end();
  reserva = undefined;
}

export async function consultar(sql, parametros = []) {
  return (await reserva.query(sql, parametros)).rows;
}

export async function consultarUno(sql, parametros = []) {
  return (await consultar(sql, parametros))[0] ?? null;
}

/** Ejecuta `tarea(cliente)` completa o no la ejecuta. */
export async function enTransaccion(tarea) {
  const cliente = await reserva.connect();
  try {
    await cliente.query('BEGIN');
    const resultado = await tarea(cliente);
    await cliente.query('COMMIT');
    return resultado;
  } catch (error) {
    await cliente.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    cliente.release();
  }
}
