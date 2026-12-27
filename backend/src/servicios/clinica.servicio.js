// Pacientes, fichas y sesiones clínicas. `usuario` siempre viene del acceso verificado,
// nunca de datos enviados por el navegador.
import * as fichas from '../datos/fichas.datos.js';
import * as pacientes from '../datos/pacientes.datos.js';
import * as sesiones from '../datos/sesiones.datos.js';
import { conflicto, esDuplicado, noEncontrado } from '../errores/errores.js';

const POR_PAGINA = 30;
const pacienteInexistente = () => noEncontrado('No encontramos ese paciente entre los tuyos.');
const fichaInexistente = () => noEncontrado('No encontramos esa ficha clínica.');
const sesionInexistente = () => noEncontrado('No encontramos esa sesión.');

export async function crearPaciente(usuario, datos) {
  try {
    return await pacientes.crear(usuario.medicoId, datos);
  } catch (error) {
    if (!esDuplicado(error, 'pacientes_medico_id_rut_key')) throw error;
    const mensaje = 'Ya tienes un paciente con este RUT.';
    throw conflicto(mensaje, { rut: mensaje });
  }
}

export const listarPacientes = async (usuario, { buscar, pagina }) => ({
  ...(await pacientes.listar(usuario.medicoId, { texto: buscar, pagina, porPagina: POR_PAGINA })),
  pagina,
  porPagina: POR_PAGINA,
});

export async function obtenerPaciente(usuario, pacienteId) {
  return (await pacientes.buscar(usuario.medicoId, pacienteId)) ?? falla(pacienteInexistente());
}

export async function crearFicha(usuario, pacienteId) {
  try {
    return (await fichas.crear(usuario.medicoId, pacienteId)) ?? falla(pacienteInexistente());
  } catch (error) {
    if (esDuplicado(error, 'fichas_clinicas_paciente_id_key')) throw conflicto('Este paciente ya tiene ficha clínica.');
    throw error;
  }
}

export async function obtenerFicha(usuario, fichaId) {
  return (await fichas.buscar(usuario.medicoId, fichaId)) ?? falla(fichaInexistente());
}

export async function listarSesiones(usuario, fichaId) {
  await obtenerFicha(usuario, fichaId);
  return sesiones.listar(usuario.medicoId, fichaId);
}

export async function crearSesion(usuario, fichaId, datos) {
  const sesion = await sesiones.crear({ medicoId: usuario.medicoId, usuarioId: usuario.id, fichaId, datos });
  return sesion ?? falla(fichaInexistente());
}

export async function obtenerSesion(usuario, fichaId, sesionId) {
  return (await sesiones.buscar(usuario.medicoId, fichaId, sesionId)) ?? falla(sesionInexistente());
}

export async function editarSesion(usuario, fichaId, sesionId, { version, ...datos }) {
  const actual = await obtenerSesion(usuario, fichaId, sesionId);
  // Guardar sin cambios no genera una versión nueva.
  if (actual.version === version && Object.keys(datos).every((campo) => datos[campo] === actual[campo])) return actual;
  const editada = await sesiones.actualizar({
    medicoId: usuario.medicoId, usuarioId: usuario.id, fichaId, sesionId, version, datos,
  });
  return editada ?? falla(conflicto(
    'Esta sesión se modificó en otra ventana. Copia tu texto, vuelve a abrir la sesión e incorpóralo.',
  ));
}

export async function listarVersiones(usuario, fichaId, sesionId) {
  await obtenerSesion(usuario, fichaId, sesionId);
  return sesiones.listarVersiones(usuario.medicoId, fichaId, sesionId);
}

function falla(error) {
  throw error;
}
