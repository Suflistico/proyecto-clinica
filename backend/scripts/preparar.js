// Primera instalación: crea la base de datos, configuracion/.env, las tablas y el administrador.
// Se puede repetir sin riesgo: no borra datos ni reemplaza un .env existente.
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { chmod, readFile, writeFile } from 'node:fs/promises';
import pg from 'pg';
import { RAIZ, RUTA_ENV } from '../src/config/entorno.js';
import { conectar, desconectar } from '../src/datos/conexion.js';
import { existeAdministrador } from '../src/servicios/usuarios.servicio.js';
import { pedirAdministrador } from './administrador.js';
import { preguntar, preguntarContrasena } from './consola.js';
import { migrar } from './migraciones.js';

const ROL = 'clinica_app';
const BASES = ['clinica', 'clinica_pruebas'];

async function crearBases() {
  console.log('Conexión con PostgreSQL (la misma cuenta que usas en pgAdmin):');
  const host = await preguntar('Servidor', 'localhost');
  const port = Number(await preguntar('Puerto', '5432'));
  const user = await preguntar('Usuario', 'postgres');
  const password = await preguntarContrasena('Contraseña');
  const cliente = new pg.Client({ host, port, user, password, database: 'postgres', connectionTimeoutMillis: 5000 });
  await cliente.connect();
  try {
    const clave = randomBytes(24).toString('hex');
    const rol = await cliente.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [ROL]);
    // El sistema usa una cuenta propia y sin privilegios de administración.
    await cliente.query(`${rol.rowCount ? 'ALTER' : 'CREATE'} ROLE ${ROL} LOGIN PASSWORD '${clave}'`);
    for (const base of BASES) {
      const existe = await cliente.query('SELECT 1 FROM pg_database WHERE datname = $1', [base]);
      if (!existe.rowCount) await cliente.query(`CREATE DATABASE ${base} OWNER ${ROL}`);
      await cliente.query(`REVOKE ALL ON DATABASE ${base} FROM PUBLIC`);
    }
    const url = (base) => `postgres://${ROL}:${clave}@${host}:${port}/${base}`;
    const ejemplo = await readFile(`${RAIZ}configuracion/.env.ejemplo`, 'utf8');
    const contenido = ejemplo
      .replace(/^DATABASE_URL=.*$/m, `DATABASE_URL=${url('clinica')}`)
      .replace(/^DATABASE_URL_PRUEBAS=.*$/m, `DATABASE_URL_PRUEBAS=${url('clinica_pruebas')}`);
    await writeFile(RUTA_ENV, contenido, { mode: 0o600 });
    await chmod(RUTA_ENV, 0o600).catch(() => {});
    console.log('Bases de datos creadas y configuracion/.env escrito.\n');
  } finally {
    await cliente.end();
  }
}

try {
  if (existsSync(RUTA_ENV)) console.log('Se usará configuracion/.env, que ya existe.');
  else {
    await crearBases();
    process.loadEnvFile(RUTA_ENV);
  }
  await migrar(process.env.DATABASE_URL);
  console.log('Tablas al día.\n');
  conectar(process.env.DATABASE_URL);
  if (await existeAdministrador()) console.log('Ya existe un administrador.');
  else await pedirAdministrador();
  console.log('\nListo. Inicia el sistema con: npm run desarrollo');
} catch (error) {
  const motivos = {
    ECONNREFUSED: 'PostgreSQL no responde. Ábrelo e intenta de nuevo.',
    '28P01': 'Usuario o contraseña de PostgreSQL incorrectos.',
    42501: 'Esa cuenta de PostgreSQL no puede crear bases de datos. Usa la cuenta administradora.',
  };
  console.error(`\n${motivos[error.code] ?? error.message ?? error}`);
  process.exitCode = 1;
} finally {
  await desconectar();
}
