import { consultar, consultarUno, enTransaccion } from './conexion.js';

export const buscarPorNombre = (nombreUsuario) =>
  consultarUno(
    'SELECT id, hash_contrasena AS "hashContrasena", rol, activo FROM usuarios WHERE nombre_usuario = $1',
    [nombreUsuario],
  );

export const crearAdministrador = ({ nombreUsuario, hashContrasena }) =>
  consultarUno(
    `INSERT INTO usuarios (nombre_usuario, hash_contrasena, rol)
     VALUES ($1, $2, 'administrador') RETURNING id, nombre_usuario AS "nombreUsuario"`,
    [nombreUsuario, hashContrasena],
  );

export const existeAdministrador = async () =>
  (await consultarUno(`SELECT EXISTS (SELECT 1 FROM usuarios WHERE rol = 'administrador') AS existe`)).existe;

export const crearMedico = ({ nombreCompleto, nombreUsuario, hashContrasena }) =>
  enTransaccion(async (cliente) => {
    const usuario = await cliente.query(
      `INSERT INTO usuarios (nombre_usuario, hash_contrasena, rol) VALUES ($1, $2, 'medico') RETURNING id`,
      [nombreUsuario, hashContrasena],
    );
    const medico = await cliente.query(
      `INSERT INTO medicos (usuario_id, nombre_completo) VALUES ($1, $2)
       RETURNING id, nombre_completo AS "nombreCompleto", creado_en AS "creadoEn"`,
      [usuario.rows[0].id, nombreCompleto],
    );
    return { ...medico.rows[0], nombreUsuario, activo: true };
  });

export const listarMedicos = () =>
  consultar(
    `SELECT m.id, m.nombre_completo AS "nombreCompleto", u.nombre_usuario AS "nombreUsuario",
            u.activo, m.creado_en AS "creadoEn"
       FROM medicos m JOIN usuarios u ON u.id = m.usuario_id
      ORDER BY m.nombre_completo, m.id`,
  );
