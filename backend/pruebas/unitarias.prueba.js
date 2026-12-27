import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calcularDigitoVerificador, mostrarRut, normalizarRut } from '../../compartido/rut.js';
import { protegerContrasena, verificarContrasena } from '../src/autenticacion/contrasena.js';
import { esquemaEdicionSesion, esquemaMedico, esquemaPaciente, esquemaSesion, hoy, validar } from '../src/validaciones/esquemas.js';

const campos = (esquema, datos) => {
  try { validar(esquema, datos); return {}; } catch (error) { return error.campos; }
};

test('RUT: acepta los formatos habituales y los unifica', () => {
  for (const rut of ['12.345.678-5', '12345678-5', '123456785', ' 12345678-5 ']) assert.equal(normalizarRut(rut), '12345678-5');
  assert.equal(calcularDigitoVerificador('11111111'), '1');
  assert.equal(calcularDigitoVerificador('10000013'), 'K');
  assert.equal(normalizarRut('10.000.013-k'), '10000013-K');
  assert.equal(mostrarRut('12345678-5'), '12.345.678-5');
  assert.equal(mostrarRut('9999999-3'), '9.999.999-3');
});

test('RUT: rechaza dígito incorrecto, puntos mal puestos y texto', () => {
  for (const rut of ['12345678-4', '1234.5678-5', '12.345.6785-', 'abc', '', null, '0-0', "1' OR '1'='1"]) assert.equal(normalizarRut(rut), null, String(rut));
});

test('contraseña: se guarda protegida y se verifica', async () => {
  const guardada = await protegerContrasena('mi clave secreta');
  assert.ok(!guardada.includes('mi clave secreta'));
  assert.notEqual(guardada, await protegerContrasena('mi clave secreta'));
  assert.equal(await verificarContrasena('mi clave secreta', guardada), true);
  assert.equal(await verificarContrasena('otra', guardada), false);
});

test('médico: exige usuario y contraseña válidos', () => {
  assert.deepEqual(Object.keys(campos(esquemaMedico, {})).sort(), ['contrasena', 'nombreCompleto', 'nombreUsuario']);
  assert.ok(campos(esquemaMedico, { nombreCompleto: 'Ana Rojas', nombreUsuario: 'ana', contrasena: 'corta' }).contrasena);
  assert.ok(campos(esquemaMedico, { nombreCompleto: 'Ana Rojas', nombreUsuario: 'ana.rojas', contrasena: 'Ana.Rojas-2026' }).contrasena);
  assert.ok(campos(esquemaMedico, { nombreCompleto: 'Ana Rojas', nombreUsuario: 'ana rojas', contrasena: 'x'.repeat(12) }).nombreUsuario);
});

test('paciente: valida teléfono y campos obligatorios', () => {
  assert.deepEqual(Object.keys(campos(esquemaPaciente, {})).sort(), ['nombreCompleto', 'rut', 'telefono']);
  const base = { nombreCompleto: 'Rosa Soto', rut: '12.345.678-5' };
  assert.equal(validar(esquemaPaciente, { ...base, telefono: '+56 9 1234-5678' }).telefono, '+56912345678');
  assert.ok(campos(esquemaPaciente, { ...base, telefono: '123' }).telefono);
});

test('sesión: valida fecha y evaluación', () => {
  const base = { evaluacion: 'Texto' };
  for (const fechaAtencion of ['2026-02-30', '30-01-2026', '9999-01-01', '', undefined, 5]) {
    assert.ok(campos(esquemaSesion, { ...base, fechaAtencion }).fechaAtencion, String(fechaAtencion));
  }
  assert.deepEqual(campos(esquemaSesion, { ...base, fechaAtencion: hoy() }), {});
  assert.ok(campos(esquemaSesion, { evaluacion: '   ', fechaAtencion: hoy() }).evaluacion);
  assert.ok(campos(esquemaSesion, { evaluacion: 'a\0b', fechaAtencion: hoy() }).evaluacion);
});

test('sesión: al editar, omitir un campo es un error y no un borrado', () => {
  assert.deepEqual(
    Object.keys(campos(esquemaEdicionSesion, { fechaAtencion: hoy(), evaluacion: 'x', version: 1 })).sort(),
    ['evolucion', 'informacionAdicional', 'observaciones', 'progresos'],
  );
});
