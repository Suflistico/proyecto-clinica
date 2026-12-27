import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const RAIZ = fileURLToPath(new URL('../../../', import.meta.url));
export const RUTA_ENV = `${RAIZ}configuracion/.env`;

// Las variables que ya existen en el sistema tienen prioridad sobre el archivo.
if (existsSync(RUTA_ENV)) process.loadEnvFile(RUTA_ENV);

function entero(nombre, porDefecto, minimo) {
  const valor = Number(process.env[nombre] || porDefecto);
  if (!Number.isInteger(valor) || valor < minimo) {
    throw new Error(`La variable ${nombre} debe ser un número entero mayor o igual a ${minimo}.`);
  }
  return valor;
}

const modo = process.env.ENTORNO || 'desarrollo';
if (!['desarrollo', 'produccion'].includes(modo)) {
  throw new Error('ENTORNO debe ser "desarrollo" o "produccion".');
}

export const entorno = {
  produccion: modo === 'produccion',
  puerto: entero('PUERTO', 3000, 1),
  direccion: process.env.DIRECCION || '127.0.0.1',
  urlBaseDeDatos: process.env.DATABASE_URL || '',
  urlBaseDePruebas: process.env.DATABASE_URL_PRUEBAS || '',
  inactividadMinutos: entero('ACCESO_INACTIVIDAD_MINUTOS', 30, 1),
  maximoHoras: entero('ACCESO_MAXIMO_HORAS', 12, 1),
  proxies: entero('PROXIES_DE_CONFIANZA', 0, 0),
  zonaHoraria: process.env.ZONA_HORARIA || 'America/Santiago',
  carpetaPg: process.env.PG_BIN || '',
  carpetaRespaldos: process.env.CARPETA_RESPALDOS || `${RAIZ}respaldos`,
};
