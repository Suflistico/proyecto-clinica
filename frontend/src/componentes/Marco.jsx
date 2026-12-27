import { useState } from 'react';
import { Link, Outlet } from 'react-router';
import { useAcceso } from '../Acceso.jsx';

export function Marco() {
  const { usuario, salir } = useAcceso();
  const [error, setError] = useState(null);
  return (
    <>
      <a className="salto" href="#contenido">Ir al contenido</a>
      <header className="barra">
        <Link className="marca" to="/">Gestión clínica</Link>
        <div className="cuenta">
          <span>{usuario.nombreCompleto ?? 'Administrador'}</span>
          <button type="button" className="boton-barra" onClick={() => salir().catch(setError)}>Cerrar sesión</button>
        </div>
      </header>
      <main id="contenido">
        {error && <p className="aviso aviso-error" role="alert">No se pudo cerrar la sesión: {error.message}</p>}
        <Outlet />
      </main>
    </>
  );
}
