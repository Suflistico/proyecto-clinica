import { useState } from 'react';
import { Link, useLocation, useOutletContext, useParams } from 'react-router';
import { Aviso, Cargando, Confirmacion } from '../componentes/Estados.jsx';
import { contar, mostrarFecha, mostrarMomento } from '../formato.js';
import { useDatos } from '../useDatos.js';
import { CAMPOS } from './campos-sesion.js';

export function Sesion() {
  const { fichaId } = useOutletContext();
  const { sesionId } = useParams();
  const { state } = useLocation();
  const ruta = `/fichas/${fichaId}/sesiones/${sesionId}`;
  const { datos: sesion, error, recargar } = useDatos(ruta);
  if (error) return <Aviso error={error} alReintentar={recargar} />;
  if (!sesion) return <Cargando />;
  return (
    <article key={sesion.id}>
      {state?.guardada && <Confirmacion>Sesión guardada.</Confirmacion>}
      <div className="encabezado">
        <h2>{mostrarFecha(sesion.fechaAtencion)}</h2>
        <Link className="boton" to={`${ruta}/editar`}>Editar sesión</Link>
      </div>
      <Contenido sesion={sesion} />
      <footer className="pie-sesion">
        <p className="tenue">
          {sesion.version === 1 ? `Registrada el ${mostrarMomento(sesion.creadoEn)}.` : `Última modificación: ${mostrarMomento(sesion.guardadoEn)}.`}
        </p>
        {sesion.version > 1 && <VersionesAnteriores ruta={ruta} cantidad={sesion.version - 1} />}
      </footer>
    </article>
  );
}

const Contenido = ({ sesion }) => (
  <dl className="notas">
    {CAMPOS.filter(([campo]) => sesion[campo]).map(([campo, titulo]) => (
      <div key={campo}><dt>{titulo}</dt><dd>{sesion[campo]}</dd></div>
    ))}
  </dl>
);

function VersionesAnteriores({ ruta, cantidad }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <details className="versiones" onToggle={(e) => setAbierto(e.currentTarget.open)}>
      <summary>Ver {contar(cantidad, 'versión anterior', 'versiones anteriores')}</summary>
      {abierto && <Lista ruta={ruta} />}
    </details>
  );
}

function Lista({ ruta }) {
  const { datos, error, recargar } = useDatos(`${ruta}/versiones`);
  if (error) return <Aviso error={error} alReintentar={recargar} />;
  if (!datos) return <Cargando />;
  return datos.map((v) => (
    <section key={v.version}>
      <h3>Guardada el {mostrarMomento(v.guardadoEn)} por {v.guardadoPor}</h3>
      <p className="tenue">Fecha de atención: {mostrarFecha(v.fechaAtencion)}</p>
      <Contenido sesion={v} />
    </section>
  ));
}
