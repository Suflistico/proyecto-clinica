-- Accesos abiertos (inicio de sesion). Se llaman "accesos" para no confundirlos con las
-- sesiones clinicas. Solo se guarda el hash del token: leer esta tabla no permite entrar.

CREATE TABLE accesos (
  hash_token   text PRIMARY KEY,
  usuario_id   uuid NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  ultimo_uso   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX accesos_por_usuario ON accesos (usuario_id);
