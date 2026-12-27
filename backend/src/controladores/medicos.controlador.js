import * as servicio from '../servicios/usuarios.servicio.js';
import { esquemaMedico, validar } from '../validaciones/esquemas.js';

export const listar = async (_req, res) => res.json(await servicio.listarMedicos());
export const crear = async (req, res) =>
  res.status(201).json(await servicio.crearMedico(validar(esquemaMedico, req.body)));
