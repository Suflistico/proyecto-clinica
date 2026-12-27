import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { mostrarRut } from '../../../compartido/rut.js';
import { api } from '../api.js';
import { Aviso, Cargando, Confirmacion } from '../componentes/Estados.jsx';
import { mostrarMomento } from '../formato.js';
import { useDatos } from '../useDatos.js';

export function Paciente() {
  const { pacienteId } = useParams();
  const { state } = useLocation();
  const navegar = useNavigate();
  const { datos: paciente, error, recargar } = useDatos(`/pacientes/${pacienteId}`);
  const [creando, setCreando] = useState(false);
  const [errorFicha, setErrorFicha] = useState(null);

  async function crearFicha() {
    setCreando(true);
    setErrorFicha(null);
    try {
      const ficha = await api(`/pacientes/${pacienteId}/ficha`, { metodo: 'POST' });
      navegar(`/fichas/${ficha.id}`);
    } catch (e) {
      setErrorFicha(e);
      setCreando(false);
      if (e.estado === 409) recargar(); // Ya se había creado: aparecerá "Abrir ficha clínica".
    }
  }

  return (
    <div className="pagina angosta">
      <Link className="volver" to="/pacientes">Volver a pacientes</Link>
      {error && <Aviso error={error} alReintentar={recargar} />}
      {!paciente && !error && <Cargando />}
      {paciente && (
        <>
          <h1>{paciente.nombreCompleto}</h1>
          {state?.registrado && <Confirmacion>Paciente registrado.</Confirmacion>}
          <div className="hoja">
            <dl className="datos">
              <div><dt>RUT</dt><dd className="cifras">{mostrarRut(paciente.rut)}</dd></div>
              <div><dt>Teléfono</dt><dd className="cifras"><a href={`tel:${paciente.telefono}`}>{paciente.telefono}</a></dd></div>
              <div><dt>Registrado</dt><dd>{mostrarMomento(paciente.creadoEn)}</dd></div>
            </dl>
            {errorFicha && <Aviso error={errorFicha} />}
            {paciente.fichaId
              ? <Link className="boton boton-principal" to={`/fichas/${paciente.fichaId}`}>Abrir ficha clínica</Link>
              : <button type="button" className="boton boton-principal" disabled={creando} onClick={crearFicha}>{creando ? 'Creando…' : 'Crear ficha clínica'}</button>}
          </div>
        </>
      )}
    </div>
  );
}
