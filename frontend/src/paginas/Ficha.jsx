import { Link, NavLink, Outlet, useMatch, useParams } from 'react-router';
import { mostrarRut } from '../../../compartido/rut.js';
import { Aviso, Cargando } from '../componentes/Estados.jsx';
import { contar, mostrarFecha } from '../formato.js';
import { useDatos } from '../useDatos.js';

export function Ficha() {
  const { fichaId } = useParams();
  const ficha = useDatos(`/fichas/${fichaId}`);
  const historial = useDatos(`/fichas/${fichaId}/sesiones`);
  const enInicio = useMatch('/fichas/:fichaId');
  const error = ficha.error ?? historial.error;
  if (error && !(ficha.datos && historial.datos)) {
    return <div className="pagina"><Aviso error={error} alReintentar={() => { ficha.recargar(); historial.recargar(); }} /></div>;
  }
  if (!ficha.datos || !historial.datos) return <div className="pagina"><Cargando /></div>;

  const { paciente } = ficha.datos;
  const sesiones = historial.datos;
  return (
    <div className="pagina">
      <Link className="volver" to={`/pacientes/${paciente.id}`}>Volver al paciente</Link>
      <div className="carpeta">
        <header className="pestana">
          <h1>{paciente.nombreCompleto}</h1>
          <p><span>RUT <span className="cifras">{mostrarRut(paciente.rut)}</span></span><span>Teléfono <span className="cifras">{paciente.telefono}</span></span></p>
        </header>
        <div className={`interior ${enInicio ? 'en-inicio' : ''}`}>
          <aside className="historial">
            <Link className="boton boton-principal ancho" to={`/fichas/${fichaId}/sesiones/nueva`}>Nueva sesión</Link>
            <h2>Historial <span className="tenue">{contar(sesiones.length, 'sesión', 'sesiones')}</span></h2>
            <ol>
              {sesiones.map((s) => (
                <li key={s.id}>
                  <NavLink to={`/fichas/${fichaId}/sesiones/${s.id}`}>
                    <time dateTime={s.fechaAtencion}>{mostrarFecha(s.fechaAtencion)}</time>
                    <span className="extracto">{s.evaluacion}</span>
                  </NavLink>
                </li>
              ))}
            </ol>
          </aside>
          <section className="contenido">
            {!enInicio && <Link className="volver solo-movil" to={`/fichas/${fichaId}`}>Ver historial</Link>}
            <Outlet context={{ fichaId, sesiones, actualizarHistorial: historial.recargar }} />
          </section>
        </div>
      </div>
    </div>
  );
}

export function FichaInicio() {
  return <p className="vacio">Elige una sesión del historial para leerla, o registra una nueva.</p>;
}
