import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import { consultar } from '../src/datos/conexion.js';
import { hoy } from '../src/validaciones/esquemas.js';
import { CLAVE, iniciarSistema } from './apoyo.js';

let sistema;
before(async () => { sistema = await iniciarSistema(); });
after(() => sistema.detener());

const sesion = (cambios = {}) => ({
  fechaAtencion: '2026-03-10', evaluacion: 'Dolor lumbar', observaciones: 'Obs', evolucion: 'Evo',
  progresos: 'Pro', informacionAdicional: 'Info', ...cambios,
});
const soloContenido = ({ fechaAtencion, evaluacion, observaciones, evolucion, progresos, informacionAdicional }) =>
  ({ fechaAtencion, evaluacion, observaciones, evolucion, progresos, informacionAdicional });

test('flujo completo: crear médico, ingresar, paciente, ficha, sesión, editar y salir', async () => {
  const admin = await sistema.ingresarComo('admin');
  const alta = await admin.post('/medicos', { nombreCompleto: 'Ana Rojas', nombreUsuario: 'Ana.Rojas', contrasena: CLAVE });
  assert.equal(alta.estado, 201);
  assert.ok(!alta.texto.includes('scrypt') && !alta.texto.includes(CLAVE));
  const listado = await admin.get('/medicos');
  assert.deepEqual(listado.datos.map((m) => m.nombreUsuario), ['ana.rojas']);
  assert.ok(!listado.texto.toLowerCase().includes('contrasena'));

  const medico = await sistema.ingresarComo('ana.rojas');
  assert.equal((await medico.get('/acceso')).datos.rol, 'medico');
  const paciente = await medico.post('/pacientes', { nombreCompleto: 'José Núñez', rut: '12.345.678-5', telefono: '+56 9 1234 5678' });
  assert.equal(paciente.estado, 201);
  assert.equal(paciente.datos.rut, '12345678-5');
  assert.equal(paciente.datos.fichaId, null);

  const ficha = await medico.post(`/pacientes/${paciente.datos.id}/ficha`);
  assert.equal(ficha.estado, 201);
  assert.equal((await medico.post(`/pacientes/${paciente.datos.id}/ficha`)).estado, 409);
  const ruta = `/fichas/${ficha.datos.id}`;
  assert.equal((await medico.get(ruta)).datos.paciente.nombreCompleto, 'José Núñez');

  const creada = await medico.post(`${ruta}/sesiones`, sesion());
  assert.equal(creada.estado, 201);
  await medico.post(`${ruta}/sesiones`, sesion({ fechaAtencion: '2026-04-01', evaluacion: 'Control' }));
  assert.deepEqual((await medico.get(`${ruta}/sesiones`)).datos.map((s) => s.fechaAtencion), ['2026-04-01', '2026-03-10']);

  const rutaSesion = `${ruta}/sesiones/${creada.datos.id}`;
  assert.deepEqual(soloContenido((await medico.get(rutaSesion)).datos), sesion());
  const editada = await medico.put(rutaSesion, sesion({ evaluacion: 'Dolor lumbar, mejor', version: 1 }));
  assert.equal(editada.datos.version, 2);
  assert.equal((await medico.get(rutaSesion)).datos.evaluacion, 'Dolor lumbar, mejor');

  const versiones = (await medico.get(`${rutaSesion}/versiones`)).datos;
  assert.equal(versiones.length, 1);
  assert.deepEqual(soloContenido(versiones[0]), sesion());
  assert.equal(versiones[0].guardadoPor, 'ana.rojas');

  const atrasada = await medico.put(rutaSesion, sesion({ evaluacion: 'Pisaría el cambio', version: 1 }));
  assert.equal(atrasada.estado, 409);
  const sinCambios = await medico.put(rutaSesion, sesion({ evaluacion: 'Dolor lumbar, mejor', version: 2 }));
  assert.equal(sinCambios.datos.version, 2);

  const conCookie = medico.cookie;
  assert.equal((await medico.borrar('/acceso')).estado, 204);
  medico.cookie = conCookie; // Reutilizar la cookie antigua no debe servir
  assert.equal((await medico.get('/pacientes')).estado, 401);
});

describe('privacidad entre médicos', () => {
  let a; let b; let deA; let deB;
  const preparar = async (cliente) => {
    // Mismo RUT en ambos: no debe chocar ni revelar que la persona es paciente de otro médico.
    const paciente = (await cliente.post('/pacientes', { nombreCompleto: 'Paciente Compartido', rut: '11.111.111-1', telefono: '912345678' })).datos;
    const ficha = (await cliente.post(`/pacientes/${paciente.id}/ficha`)).datos;
    const registro = (await cliente.post(`/fichas/${ficha.id}/sesiones`, sesion({ evaluacion: 'SECRETO' }))).datos;
    return { paciente: paciente.id, ficha: ficha.id, sesion: registro.id };
  };
  before(async () => {
    a = await sistema.medico('medico.a');
    b = await sistema.medico('medico.b');
    deA = await preparar(a);
    deB = await preparar(b);
  });

  test('cada médico ve solo sus pacientes', async () => {
    assert.deepEqual((await a.get('/pacientes')).datos.pacientes.map((p) => p.id), [deA.paciente]);
    assert.deepEqual((await b.get('/pacientes')).datos.pacientes.map((p) => p.id), [deB.paciente]);
  });

  test('todo lo ajeno responde igual que si no existiera', async () => {
    const intentos = (x) => [
      ['GET', `/pacientes/${x.paciente}`], ['POST', `/pacientes/${x.paciente}/ficha`],
      ['GET', `/fichas/${x.ficha}`], ['GET', `/fichas/${x.ficha}/sesiones`],
      ['POST', `/fichas/${x.ficha}/sesiones`, sesion()],
      ['GET', `/fichas/${x.ficha}/sesiones/${x.sesion}`],
      ['PUT', `/fichas/${x.ficha}/sesiones/${x.sesion}`, sesion({ version: 1 })],
      ['GET', `/fichas/${x.ficha}/sesiones/${x.sesion}/versiones`],
    ];
    const inexistente = { paciente: randomUUID(), ficha: randomUUID(), sesion: randomUUID() };
    const ajenas = intentos(deA);
    const vacias = intentos(inexistente);
    for (const [i, [metodo, ruta, cuerpo]] of ajenas.entries()) {
      const r = await b.pedir(metodo, ruta, cuerpo);
      const control = await b.pedir(...vacias[i]);
      assert.equal(r.estado, 404, `${metodo} ${ruta}`);
      assert.equal(r.texto, control.texto);
    }
    const intacta = await a.get(`/fichas/${deA.ficha}/sesiones`);
    assert.equal(intacta.datos.length, 1);
    assert.equal(intacta.datos[0].evaluacion, 'SECRETO');
  });

  test('una sesión ajena no se alcanza a través de la ficha propia', async () => {
    const ruta = `/fichas/${deB.ficha}/sesiones/${deA.sesion}`;
    assert.equal((await b.get(ruta)).estado, 404);
    assert.equal((await b.put(ruta, sesion({ version: 1 }))).estado, 404);
    assert.equal((await b.get(`${ruta}/versiones`)).estado, 404);
  });

  test('el médico enviado por el navegador se ignora', async () => {
    const [{ id: medicoA }] = await consultar(`SELECT m.id FROM medicos m JOIN usuarios u ON u.id = m.usuario_id WHERE u.nombre_usuario = 'medico.a'`);
    const r = await b.post('/pacientes', { nombreCompleto: 'Paciente de B', rut: '22.222.222-2', telefono: '912345678', medicoId: medicoA });
    assert.equal(r.estado, 201);
    assert.equal((await a.get(`/pacientes/${r.datos.id}`)).estado, 404);
  });
});

describe('roles y acceso', () => {
  test('sin ingresar no se accede a nada', async () => {
    const anonimo = sistema.cliente();
    for (const ruta of ['/acceso', '/medicos', '/pacientes', `/fichas/${randomUUID()}`, '/cualquiera']) {
      assert.equal((await anonimo.get(ruta)).estado, 401, ruta);
    }
    anonimo.cookie = 'acceso=inventado';
    assert.equal((await anonimo.get('/pacientes')).estado, 401);
  });

  test('el administrador no ve datos clínicos y el médico no administra', async () => {
    const admin = await sistema.ingresarComo('admin');
    assert.equal((await admin.get('/pacientes')).estado, 403);
    assert.equal((await admin.get(`/fichas/${randomUUID()}/sesiones`)).estado, 403);
    const medico = await sistema.medico('sin.privilegios');
    assert.equal((await medico.get('/medicos')).estado, 403);
    assert.equal((await medico.post('/medicos', { nombreCompleto: 'X Y Z', nombreUsuario: 'xyz', contrasena: CLAVE })).estado, 403);
  });

  test('usuario inexistente, contraseña incorrecta y cuenta inactiva dan la misma respuesta', async () => {
    await sistema.medico('inactivo');
    const abierto = await sistema.ingresarComo('inactivo');
    await consultar(`UPDATE usuarios SET activo = false WHERE nombre_usuario = 'inactivo'`);
    assert.equal((await abierto.get('/pacientes')).estado, 401);
    const c = sistema.cliente();
    const respuestas = [
      await c.post('/acceso', { nombreUsuario: 'nadie', contrasena: CLAVE }),
      await c.post('/acceso', { nombreUsuario: 'admin', contrasena: 'incorrecta' }),
      await c.post('/acceso', { nombreUsuario: 'inactivo', contrasena: CLAVE }),
    ];
    for (const r of respuestas) {
      assert.equal(r.estado, 401);
      assert.equal(r.texto, respuestas[0].texto);
    }
  });

  test('el acceso vence por inactividad y por duración máxima', async () => {
    for (const columna of ['ultimo_uso', 'creado_en']) {
      const medico = await sistema.ingresarComo('sin.privilegios');
      assert.equal((await medico.get('/pacientes')).estado, 200);
      await consultar(`UPDATE accesos SET ${columna} = now() - interval '2 days'`);
      assert.equal((await medico.get('/pacientes')).estado, 401, columna);
    }
  });

  test('la cookie no es legible por scripts y otro sitio no puede enviar solicitudes', async () => {
    const c = sistema.cliente();
    const r = await c.post('/acceso', { nombreUsuario: 'admin', contrasena: CLAVE });
    assert.match(r.cabeceras.get('set-cookie'), /HttpOnly/i);
    assert.match(r.cabeceras.get('set-cookie'), /SameSite=Strict/i);
    assert.equal(r.cabeceras.get('cache-control'), 'no-store');
    assert.equal((await c.pedir('POST', '/medicos', {}, { 'X-Solicitud': '' })).estado, 403);
  });

  test('los intentos fallidos repetidos se bloquean', async () => {
    const c = sistema.cliente();
    const estados = [];
    for (let i = 0; i < 9; i += 1) estados.push((await c.post('/acceso', { nombreUsuario: 'victima', contrasena: 'x' })).estado);
    assert.deepEqual(estados, [...Array(8).fill(401), 429]);
  });
});

describe('validaciones y errores', () => {
  let medico; let ficha;
  before(async () => {
    medico = await sistema.medico('validaciones');
    const p = await medico.post('/pacientes', { nombreCompleto: 'María Ñandú Pérez', rut: '7.654.321-6', telefono: '912345678' });
    ficha = (await medico.post(`/pacientes/${p.datos.id}/ficha`)).datos.id;
  });

  test('el servidor rechaza datos inválidos y dice qué campo corregir', async () => {
    const p = await medico.post('/pacientes', { nombreCompleto: '', rut: '1-1', telefono: 'x' });
    assert.equal(p.estado, 400);
    assert.deepEqual(Object.keys(p.datos.error.campos).sort(), ['nombreCompleto', 'rut', 'telefono']);
    const s = await medico.post(`/fichas/${ficha}/sesiones`, sesion({ fechaAtencion: '2999-01-01', evaluacion: '' }));
    assert.deepEqual(Object.keys(s.datos.error.campos).sort(), ['evaluacion', 'fechaAtencion']);
    assert.equal((await medico.get('/pacientes/no-es-un-id')).estado, 400);
    assert.equal((await medico.get('/pacientes?pagina=0')).estado, 400);
  });

  test('RUT repetido en el mismo médico y usuario repetido', async () => {
    const r = await medico.post('/pacientes', { nombreCompleto: 'Otra Persona', rut: '76543216', telefono: '912345678' });
    assert.equal(r.estado, 409);
    assert.ok(r.datos.error.campos.rut);
    const admin = await sistema.ingresarComo('admin');
    const m = await admin.post('/medicos', { nombreCompleto: 'Repetido', nombreUsuario: 'validaciones', contrasena: CLAVE });
    assert.equal(m.estado, 409);
  });

  test('la búsqueda ignora tildes, acepta RUT con puntos y trata los comodines como texto', async () => {
    const total = async (texto) => (await medico.get(`/pacientes?buscar=${encodeURIComponent(texto)}`)).datos.total;
    assert.equal(await total('maria nandu'), 1);
    assert.equal(await total('7.654.321-6'), 1);
    assert.equal(await total('%'), 0);
    assert.equal(await total("' OR 1=1 --"), 0);
  });

  test('el texto se guarda tal como se escribió', async () => {
    const texto = `<script>alert(1)</script> '); DROP TABLE pacientes; --\nTai Yang 太陽 ñ`;
    const r = await medico.post(`/fichas/${ficha}/sesiones`, sesion({ evaluacion: texto, fechaAtencion: hoy() }));
    assert.equal(r.datos.evaluacion, texto);
  });

  test('un fallo interno no revela detalles técnicos', async (t) => {
    const registro = t.mock.method(console, 'error', () => {});
    await consultar('ALTER TABLE pacientes RENAME TO pacientes_x');
    try {
      const r = await medico.get('/pacientes');
      assert.equal(r.estado, 500);
      assert.ok(!/relation|select|pacientes/i.test(r.texto));
      assert.equal(registro.mock.callCount(), 1);
    } finally {
      await consultar('ALTER TABLE pacientes_x RENAME TO pacientes');
    }
  });

  test('JSON mal escrito', async () => {
    const r = await fetch(`${sistema.base}/api/acceso`, {
      method: 'POST', headers: { 'X-Solicitud': 'gestion-clinica', 'Content-Type': 'application/json' }, body: '{mal',
    });
    assert.equal(r.status, 400);
  });
});
