import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';

export async function preguntar(texto, porDefecto = '') {
  const consola = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await consola.question(porDefecto ? `${texto} [${porDefecto}]: ` : `${texto}: `)).trim() || porDefecto;
  } finally {
    consola.close();
  }
}

/** Lee una contraseña sin mostrarla en pantalla. */
export async function preguntarContrasena(texto) {
  process.stdout.write(`${texto} (no se verá al escribir): `);
  const mudo = new Writable({ write: (_trozo, _codificacion, listo) => listo() });
  const consola = createInterface({ input: process.stdin, output: mudo, terminal: true });
  try {
    return await consola.question('');
  } finally {
    consola.close();
    process.stdout.write('\n');
  }
}
