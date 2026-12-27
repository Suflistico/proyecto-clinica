// Validacion de RUT usada por el backend y por la interfaz.

export function calcularDigitoVerificador(cuerpo) {
  let suma = 0;
  let factor = 2;
  for (const digito of [...String(cuerpo)].reverse()) {
    suma += Number(digito) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const resto = 11 - (suma % 11);
  if (resto === 11) return '0';
  if (resto === 10) return 'K';
  return String(resto);
}

/** Devuelve el RUT como "12345678-5", o null si no es valido. */
export function normalizarRut(texto) {
  const limpio = String(texto ?? '').trim().toUpperCase();
  const partes = /^(\d{1,3}(?:\.\d{3}){1,2}|\d{6,8})-?([0-9K])$/.exec(limpio);
  if (!partes) return null;
  const cuerpo = partes[1].replaceAll('.', '').replace(/^0+/, '');
  if (cuerpo.length < 6 || cuerpo.length > 8) return null;
  return calcularDigitoVerificador(cuerpo) === partes[2] ? `${cuerpo}-${partes[2]}` : null;
}

/** "12345678-5" pasa a "12.345.678-5". */
export function mostrarRut(rut) {
  const [cuerpo, digito] = rut.split('-');
  return `${cuerpo.replace(/\B(?=(\d{3})+$)/g, '.')}-${digito}`;
}
