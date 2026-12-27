-- Cada edicion conserva la version anterior. Lo hace la base de datos, no el backend,
-- para que ningun camino de escritura pueda saltarse el registro.

CREATE TABLE sesiones_versiones (
  sesion_id              uuid NOT NULL REFERENCES sesiones_clinicas (id) ON DELETE RESTRICT,
  version                integer NOT NULL,
  fecha_atencion         date NOT NULL,
  evaluacion             text NOT NULL,
  observaciones          text NOT NULL,
  evolucion              text NOT NULL,
  progresos              text NOT NULL,
  informacion_adicional  text NOT NULL,
  guardado_por           uuid NOT NULL REFERENCES usuarios (id) ON DELETE RESTRICT,
  guardado_en            timestamptz NOT NULL,
  PRIMARY KEY (sesion_id, version)
);

CREATE FUNCTION conservar_version_de_sesion() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO sesiones_versiones VALUES (
    OLD.id, OLD.version, OLD.fecha_atencion, OLD.evaluacion, OLD.observaciones,
    OLD.evolucion, OLD.progresos, OLD.informacion_adicional, OLD.guardado_por, OLD.guardado_en
  );
  NEW.id := OLD.id;
  NEW.ficha_id := OLD.ficha_id;
  NEW.creado_en := OLD.creado_en;
  NEW.version := OLD.version + 1;
  NEW.guardado_en := now();
  RETURN NEW;
END $$;

CREATE TRIGGER antes_de_editar_sesion BEFORE UPDATE ON sesiones_clinicas
  FOR EACH ROW EXECUTE FUNCTION conservar_version_de_sesion();

CREATE FUNCTION impedir_cambio_de_registro_clinico() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Los registros clinicos no se pueden borrar ni reescribir (%)', TG_TABLE_NAME;
END $$;

CREATE TRIGGER sesiones_no_se_borran BEFORE DELETE ON sesiones_clinicas
  FOR EACH ROW EXECUTE FUNCTION impedir_cambio_de_registro_clinico();
CREATE TRIGGER versiones_inmutables BEFORE UPDATE OR DELETE ON sesiones_versiones
  FOR EACH ROW EXECUTE FUNCTION impedir_cambio_de_registro_clinico();
