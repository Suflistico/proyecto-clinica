import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derivar = promisify(scrypt);
const N = 2 ** 17;
const R = 8;
const P = 1;
const LARGO = 32;
const opciones = (n, r, p) => ({ N: n, r, p, maxmem: 256 * n * r });

export async function protegerContrasena(contrasena) {
  const sal = randomBytes(16);
  const clave = await derivar(contrasena.normalize('NFKC'), sal, LARGO, opciones(N, R, P));
  return ['scrypt', N, R, P, sal.toString('base64'), clave.toString('base64')].join('$');
}

export async function verificarContrasena(contrasena, guardada) {
  const [, n, r, p, sal, clave] = guardada.split('$');
  const esperada = Buffer.from(clave, 'base64');
  const obtenida = await derivar(
    contrasena.normalize('NFKC'), Buffer.from(sal, 'base64'), esperada.length, opciones(+n, +r, +p),
  );
  return timingSafeEqual(obtenida, esperada);
}
