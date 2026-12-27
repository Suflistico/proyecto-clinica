import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { consultar, consultarUno, desconectar } from '../src/datos/conexion.js';
import { prepararBase } from './apoyo.js';

const id = {};
const insertar = async (sql, ...valores) => (await consultarUno(`${sql} RETURNING id`, valores)).id;
const rechaza = (codigo, sql, ...valores) => assert.rejects(consultar(sql, valores), { code: codigo });

before(async () => {
  await prepararBase();
  id.admin = await insertar(`INSERT INTO usuarios (nombre_usuario, hash_contrasena, rol) VALUES ('admin', 'x', 'administrador')`);
  id.usuario = await insertar(`INSERT INTO usuarios (nombre_usuario, hash_contrasena, rol) VALUES ('medico', 'x', 'medico')`);
  id.medico = await insertar(`INSERT INTO medicos (usuario_id, nombre_completo) VALUES ($1, 'Ana Rojas')`, id.usuario);
  id.paciente = await insertar(`INSERT INTO pacientes (medico_id, nombre_completo, rut, telefono) VALUES ($1, 'Rosa Soto', '12345678-5', '+56912345678')`, id.medico);
  id.ficha = await insertar('INSERT INTO fichas_clinicas (paciente_id) VALUES ($1)', id.paciente);
  id.sesion = await insertar(`INSERT INTO sesiones_clinicas (ficha_id, guardado_por, fecha_atencion, evaluacion) VALUES ($1, $2, '2026-01-10', 'Primera')`, id.ficha, id.usuario);
});
after(desconectar);

test('las relaciones no admiten registros huérfanos', async () => {
  const PACIENTE = 'INSERT INTO pacientes (medico_id, nombre_completo, rut, telefono) VALUES ($1, $2, $3, $4)';
  await rechaza('23503', PACIENTE, randomUUID(), 'Sin médico', '11111111-1', '912345678');
  await rechaza('23502', PACIENTE, null, 'Sin médico', '11111111-1', '912345678');
  await rechaza('23503', 'INSERT INTO fichas_clinicas (paciente_id) VALUES ($1)', randomUUID());
  await rechaza('23503', `INSERT INTO sesiones_clinicas (ficha_id, guardado_por, fecha_atencion, evaluacion) VALUES ($1, $2, '2026-01-01', 'x')`, randomUUID(), id.usuario);
  await rechaza('23001', 'DELETE FROM pacientes WHERE id = $1', id.paciente).catch(() => rechaza('23503', 'DELETE FROM pacientes WHERE id = $1', id.paciente));
});

test('un administrador no puede registrarse como médico', () =>
  rechaza('23503', `INSERT INTO medicos (usuario_id, nombre_completo) VALUES ($1, 'Intruso')`, id.admin));

test('hay una sola ficha por paciente y un solo RUT por médico', async () => {
  await rechaza('23505', 'INSERT INTO fichas_clinicas (paciente_id) VALUES ($1)', id.paciente);
  await rechaza('23505', `INSERT INTO pacientes (medico_id, nombre_completo, rut, telefono) VALUES ($1, 'Otra', '12345678-5', '912345678')`, id.medico);
});

test('editar una sesión conserva la versión anterior', async () => {
  await consultar(`UPDATE sesiones_clinicas SET evaluacion = 'Segunda' WHERE id = $1`, [id.sesion]);
  const actual = await consultarUno('SELECT version, evaluacion FROM sesiones_clinicas WHERE id = $1', [id.sesion]);
  assert.deepEqual(actual, { version: 2, evaluacion: 'Segunda' });
  const anteriores = await consultar('SELECT version, evaluacion FROM sesiones_versiones WHERE sesion_id = $1', [id.sesion]);
  assert.deepEqual(anteriores, [{ version: 1, evaluacion: 'Primera' }]);
});

test('los registros clínicos no se borran ni se reescriben', async () => {
  await assert.rejects(consultar('DELETE FROM sesiones_clinicas WHERE id = $1', [id.sesion]), /no se pueden borrar/);
  await assert.rejects(consultar(`UPDATE sesiones_versiones SET evaluacion = 'x'`), /no se pueden borrar/);
  await assert.rejects(consultar('DELETE FROM sesiones_versiones'), /no se pueden borrar/);
});
