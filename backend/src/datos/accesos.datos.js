import { consultar, consultarUno } from './conexion.js';

export const crear = (hashToken, usuarioId) =>
  consultar('INSERT INTO accesos (hash_token, usuario_id) VALUES ($1, $2)', [hashToken, usuarioId]);

/** Renueva el acceso si sigue vigente y devuelve al usuario conectado. */
export const renovar = (hashToken, { inactividadMinutos, maximoHoras }) =>
  consultarUno(
    `UPDATE accesos a SET ultimo_uso = now()
       FROM usuarios u LEFT JOIN medicos m ON m.usuario_id = u.id
      WHERE a.hash_token = $1 AND u.id = a.usuario_id AND u.activo
        AND a.ultimo_uso > now() - make_interval(mins => $2)
        AND a.creado_en > now() - make_interval(hours => $3)
     RETURNING u.id, u.nombre_usuario AS "nombreUsuario", u.rol, m.id AS "medicoId",
               m.nombre_completo AS "nombreCompleto"`,
    [hashToken, inactividadMinutos, maximoHoras],
  );

export const eliminar = (hashToken) => consultar('DELETE FROM accesos WHERE hash_token = $1', [hashToken]);

export const eliminarVencidos = ({ inactividadMinutos, maximoHoras }) =>
  consultar(
    `DELETE FROM accesos WHERE ultimo_uso <= now() - make_interval(mins => $1)
        OR creado_en <= now() - make_interval(hours => $2)`,
    [inactividadMinutos, maximoHoras],
  );
