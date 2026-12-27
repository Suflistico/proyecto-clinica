import * as servicio from '../servicios/clinica.servicio.js';
import {
  esquemaBusqueda, esquemaEdicionSesion, esquemaPaciente, esquemaSesion, validar, validarId,
} from '../validaciones/esquemas.js';

const ids = ({ params }) => Object.fromEntries(Object.entries(params).map(([k, v]) => [k, validarId(v)]));

export const listarPacientes = async (req, res) =>
  res.json(await servicio.listarPacientes(req.usuario, validar(esquemaBusqueda, req.query)));
export const crearPaciente = async (req, res) =>
  res.status(201).json(await servicio.crearPaciente(req.usuario, validar(esquemaPaciente, req.body)));
export const obtenerPaciente = async (req, res) =>
  res.json(await servicio.obtenerPaciente(req.usuario, ids(req).pacienteId));

export const crearFicha = async (req, res) =>
  res.status(201).json(await servicio.crearFicha(req.usuario, ids(req).pacienteId));
export const obtenerFicha = async (req, res) => res.json(await servicio.obtenerFicha(req.usuario, ids(req).fichaId));

export const listarSesiones = async (req, res) =>
  res.json(await servicio.listarSesiones(req.usuario, ids(req).fichaId));
export const crearSesion = async (req, res) => {
  const { fichaId } = ids(req);
  res.status(201).json(await servicio.crearSesion(req.usuario, fichaId, validar(esquemaSesion, req.body)));
};
export const obtenerSesion = async (req, res) => {
  const { fichaId, sesionId } = ids(req);
  res.json(await servicio.obtenerSesion(req.usuario, fichaId, sesionId));
};
export const editarSesion = async (req, res) => {
  const { fichaId, sesionId } = ids(req);
  res.json(await servicio.editarSesion(req.usuario, fichaId, sesionId, validar(esquemaEdicionSesion, req.body)));
};
export const listarVersiones = async (req, res) => {
  const { fichaId, sesionId } = ids(req);
  res.json(await servicio.listarVersiones(req.usuario, fichaId, sesionId));
};
