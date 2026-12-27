// Toda consulta recibe medicoId: un paciente ajeno se comporta igual que uno inexistente.
import { consultar, consultarUno } from './conexion.js';

const COLUMNAS = `p.id, p.nombre_completo AS "nombreCompleto", p.rut, p.telefono,
  p.creado_en AS "creadoEn", f.id AS "fichaId"`;

export const crear = (medicoId, { nombreCompleto, rut, telefono }) =>
  consultarUno(
    `INSERT INTO pacientes (medico_id, nombre_completo, rut, telefono) VALUES ($1, $2, $3, $4)
     RETURNING id, nombre_completo AS "nombreCompleto", rut, telefono, creado_en AS "creadoEn",
               NULL::uuid AS "fichaId"`,
    [medicoId, nombreCompleto, rut, telefono],
  );

export const buscar = (medicoId, pacienteId) =>
  consultarUno(
    `SELECT ${COLUMNAS} FROM pacientes p LEFT JOIN fichas_clinicas f ON f.paciente_id = p.id
      WHERE p.id = $2 AND p.medico_id = $1`,
    [medicoId, pacienteId],
  );

export async function listar(medicoId, { texto, pagina, porPagina }) {
  const patron = `%${texto.replace(/[\\%_]/g, '\\$&')}%`;
  const rutBuscado = `%${texto.replace(/[.\s\\%_]/g, '').toUpperCase()}%`;
  const filas = await consultar(
    `SELECT ${COLUMNAS}, u.ultima AS "ultimaAtencion", count(*) OVER ()::int AS total
       FROM pacientes p
       LEFT JOIN fichas_clinicas f ON f.paciente_id = p.id
       LEFT JOIN LATERAL (SELECT max(fecha_atencion) AS ultima FROM sesiones_clinicas s WHERE s.ficha_id = f.id) u ON true
      WHERE p.medico_id = $1
        AND ($2 = '' OR unaccent(p.nombre_completo) ILIKE unaccent($3)
             OR ($4 <> '%%' AND p.rut LIKE $4))
      ORDER BY unaccent(lower(p.nombre_completo)), p.id
      LIMIT $5 OFFSET $6`,
    [medicoId, texto, patron, rutBuscado, porPagina, (pagina - 1) * porPagina],
  );
  return { total: filas[0]?.total ?? 0, pacientes: filas.map(({ total, ...paciente }) => paciente) };
}
