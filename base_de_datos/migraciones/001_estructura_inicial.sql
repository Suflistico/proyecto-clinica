-- Estructura principal: usuarios, medicos, pacientes, fichas y sesiones clinicas.

CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TABLE usuarios (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre_usuario   text NOT NULL UNIQUE CHECK (nombre_usuario ~ '^[a-z0-9._-]{3,40}$'),
  hash_contrasena  text NOT NULL,
  rol              text NOT NULL CHECK (rol IN ('administrador', 'medico')),
  activo           boolean NOT NULL DEFAULT true,
  creado_en        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, rol)
);

-- La llave foranea compuesta impide asociar un medico a un usuario con otro rol.
CREATE TABLE medicos (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id       uuid NOT NULL UNIQUE,
  rol              text NOT NULL DEFAULT 'medico' CHECK (rol = 'medico'),
  nombre_completo  text NOT NULL CHECK (length(btrim(nombre_completo)) BETWEEN 3 AND 150),
  creado_en        timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (usuario_id, rol) REFERENCES usuarios (id, rol) ON DELETE RESTRICT
);

-- El RUT es unico por medico y no global: una misma persona puede atenderse con dos
-- medicos, y un aviso de "RUT ya registrado" revelaria que es paciente de otro.
CREATE TABLE pacientes (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medico_id        uuid NOT NULL REFERENCES medicos (id) ON DELETE RESTRICT,
  nombre_completo  text NOT NULL CHECK (length(btrim(nombre_completo)) BETWEEN 3 AND 150),
  rut              text NOT NULL CHECK (rut ~ '^[1-9][0-9]{0,7}-[0-9K]$'),
  telefono         text NOT NULL CHECK (telefono ~ '^\+?[0-9]{8,15}$'),
  creado_en        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (medico_id, rut)
);
CREATE INDEX pacientes_por_medico ON pacientes (medico_id, nombre_completo);

CREATE TABLE fichas_clinicas (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  paciente_id  uuid NOT NULL UNIQUE REFERENCES pacientes (id) ON DELETE RESTRICT,
  creado_en    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sesiones_clinicas (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ficha_id               uuid NOT NULL REFERENCES fichas_clinicas (id) ON DELETE RESTRICT,
  fecha_atencion         date NOT NULL,
  evaluacion             text NOT NULL CHECK (length(btrim(evaluacion)) > 0),
  observaciones          text NOT NULL DEFAULT '',
  evolucion              text NOT NULL DEFAULT '',
  progresos              text NOT NULL DEFAULT '',
  informacion_adicional  text NOT NULL DEFAULT '',
  version                integer NOT NULL DEFAULT 1,
  guardado_por           uuid NOT NULL REFERENCES usuarios (id) ON DELETE RESTRICT,
  guardado_en            timestamptz NOT NULL DEFAULT now(),
  creado_en              timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sesiones_por_ficha ON sesiones_clinicas (ficha_id, fecha_atencion DESC, creado_en DESC);
