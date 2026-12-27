import { Router } from 'express';
import { crearLimitesDeIngreso, exigirAcceso, exigirOrigenPropio, exigirRol } from '../autenticacion/proteccion.js';
import * as accesos from '../controladores/accesos.controlador.js';
import * as clinica from '../controladores/clinica.controlador.js';
import * as medicos from '../controladores/medicos.controlador.js';
import { rutaInexistente } from '../errores/manejador.js';

export function crearRutas() {
  const rutas = Router();
  rutas.use(exigirOrigenPropio);

  // Públicas
  rutas.post('/acceso', ...crearLimitesDeIngreso(), accesos.ingresar);
  rutas.delete('/acceso', accesos.salir);

  // Desde aquí, todo exige haber ingresado
  rutas.use(exigirAcceso);
  rutas.get('/acceso', accesos.mostrar);

  // Administrador
  rutas.use('/medicos', exigirRol('administrador'));
  rutas.route('/medicos').get(medicos.listar).post(medicos.crear);

  // Médico
  rutas.use(['/pacientes', '/fichas'], exigirRol('medico'));
  rutas.route('/pacientes').get(clinica.listarPacientes).post(clinica.crearPaciente);
  rutas.get('/pacientes/:pacienteId', clinica.obtenerPaciente);
  rutas.post('/pacientes/:pacienteId/ficha', clinica.crearFicha);
  rutas.get('/fichas/:fichaId', clinica.obtenerFicha);
  rutas.route('/fichas/:fichaId/sesiones').get(clinica.listarSesiones).post(clinica.crearSesion);
  rutas.route('/fichas/:fichaId/sesiones/:sesionId').get(clinica.obtenerSesion).put(clinica.editarSesion);
  rutas.get('/fichas/:fichaId/sesiones/:sesionId/versiones', clinica.listarVersiones);

  rutas.use(rutaInexistente);
  return rutas;
}
