// Cada consulta recorre sesión, ficha, paciente y médico: la propiedad se comprueba en el mismo SQL.
import { consultar, consultarUno } from './conexion.js';

const CONTENIDO = (t) => `${t}.version, ${t}.fecha_atencion AS "fechaAtencion", ${t}.evaluacion,
  ${t}.observaciones, ${t}.evolucion, ${t}.progresos, ${t}.informacion_adicional AS "informacionAdicional",
  ${t}.guardado_en AS "guardadoEn"`;
const COLUMNAS = `s.id, s.ficha_id AS "fichaId", s.creado_en AS "creadoEn", ${CONTENIDO('s')}`;
const DEL_MEDICO = `FROM sesiones_clinicas s
  JOIN fichas_clinicas f ON f.id = s.ficha_id
  JOIN pacientes p ON p.id = f.paciente_id AND p.medico_id = $1`;

const valores = (d) => [
  d.fechaAtencion, d.evaluacion, d.observaciones, d.evolucion, d.progresos, d.informacionAdicional,
];

export const crear = ({ medicoId, usuarioId, fichaId, datos }) =>
  consultarUno(
    `INSERT INTO sesiones_clinicas AS s (ficha_id, guardado_por, fecha_atencion, evaluacion,
            observaciones, evolucion, progresos, informacion_adicional)
     SELECT f.id, $3, $4, $5, $6, $7, $8, $9
       FROM fichas_clinicas f JOIN pacientes p ON p.id = f.paciente_id
      WHERE f.id = $2 AND p.medico_id = $1
     RETURNING ${COLUMNAS}`,
    [medicoId, fichaId, usuarioId, ...valores(datos)],
  );

export const listar = (medicoId, fichaId) =>
  consultar(
    `SELECT ${COLUMNAS} ${DEL_MEDICO} WHERE s.ficha_id = $2
      ORDER BY s.fecha_atencion DESC, s.creado_en DESC`,
    [medicoId, fichaId],
  );

export const buscar = (medicoId, fichaId, sesionId) =>
  consultarUno(`SELECT ${COLUMNAS} ${DEL_MEDICO} WHERE s.ficha_id = $2 AND s.id = $3`, [medicoId, fichaId, sesionId]);

/** Solo actualiza si nadie guardó otra versión entretanto. Un disparador conserva la anterior. */
export const actualizar = ({ medicoId, usuarioId, fichaId, sesionId, version, datos }) =>
  consultarUno(
    `UPDATE sesiones_clinicas s
        SET guardado_por = $5, fecha_atencion = $6, evaluacion = $7, observaciones = $8,
            evolucion = $9, progresos = $10, informacion_adicional = $11
       FROM fichas_clinicas f, pacientes p
      WHERE s.id = $3 AND s.ficha_id = $2 AND s.version = $4
        AND f.id = s.ficha_id AND p.id = f.paciente_id AND p.medico_id = $1
     RETURNING ${COLUMNAS}`,
    [medicoId, fichaId, sesionId, version, usuarioId, ...valores(datos)],
  );

export const listarVersiones = (medicoId, fichaId, sesionId) =>
  consultar(
    `SELECT ${CONTENIDO('v')}, u.nombre_usuario AS "guardadoPor" ${DEL_MEDICO}
       JOIN sesiones_versiones v ON v.sesion_id = s.id
       JOIN usuarios u ON u.id = v.guardado_por
      WHERE s.ficha_id = $2 AND s.id = $3
      ORDER BY v.version DESC`,
    [medicoId, fichaId, sesionId],
  );
