import { consultarUno } from './conexion.js';

/** Crea la ficha solo si el paciente pertenece al médico. Devuelve null si no es así. */
export const crear = (medicoId, pacienteId) =>
  consultarUno(
    `INSERT INTO fichas_clinicas (paciente_id)
     SELECT id FROM pacientes WHERE id = $2 AND medico_id = $1
     RETURNING id, paciente_id AS "pacienteId", creado_en AS "creadoEn"`,
    [medicoId, pacienteId],
  );

export async function buscar(medicoId, fichaId) {
  const fila = await consultarUno(
    `SELECT f.id, f.creado_en AS "creadoEn", p.id AS "pacienteId",
            p.nombre_completo AS "nombreCompleto", p.rut, p.telefono
       FROM fichas_clinicas f JOIN pacientes p ON p.id = f.paciente_id
      WHERE f.id = $2 AND p.medico_id = $1`,
    [medicoId, fichaId],
  );
  if (!fila) return null;
  const { id, creadoEn, pacienteId, nombreCompleto, rut, telefono } = fila;
  return { id, creadoEn, paciente: { id: pacienteId, nombreCompleto, rut, telefono } };
}
