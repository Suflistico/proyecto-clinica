import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { mostrarRut } from '../../../compartido/rut.js';
import { Aviso, Cargando } from '../componentes/Estados.jsx';
import { contar, mostrarFecha } from '../formato.js';
import { useDatos } from '../useDatos.js';

export function Pacientes() {
  const [parametros, setParametros] = useSearchParams();
  const pagina = Number(parametros.get('pagina')) || 1;
  // El texto buscado no va en la dirección: podría dejar nombres o RUT en el historial.
  const [texto, setTexto] = useState('');
  const [buscar, setBuscar] = useState('');
  useEffect(() => {
    if (texto.trim() === buscar) return undefined;
    const espera = setTimeout(() => { setBuscar(texto.trim()); setParametros({}, { replace: true }); }, 250);
    return () => clearTimeout(espera);
  }, [texto, buscar, setParametros]);

  const { datos, error, recargar } = useDatos(`/pacientes?${new URLSearchParams({ buscar, pagina })}`);
  const paginas = datos ? Math.ceil(datos.total / datos.porPagina) : 1;
  return (
    <div className="pagina">
      <div className="encabezado">
        <h1>Pacientes</h1>
        <Link className="boton boton-principal" to="/pacientes/nuevo">Nuevo paciente</Link>
      </div>
      <input className="buscador" type="search" aria-label="Buscar por nombre o RUT" placeholder="Buscar por nombre o RUT" maxLength={100} value={texto} onChange={(e) => setTexto(e.target.value)} />
      {error && <Aviso error={error} alReintentar={recargar} />}
      {!datos && !error && <Cargando />}
      {datos?.total === 0 && (buscar
        ? <p className="vacio">Ningún paciente coincide con “{buscar}”.</p>
        : <p className="vacio">Aún no tienes pacientes. <Link to="/pacientes/nuevo">Registra el primero</Link>.</p>)}
      {datos?.total > 0 && (
        <>
          <p className="tenue" role="status">{contar(datos.total, 'paciente', 'pacientes')}</p>
          <table className="tabla">
            <thead><tr><th>Nombre</th><th>RUT</th><th>Teléfono</th><th>Última atención</th></tr></thead>
            <tbody>
              {datos.pacientes.map((p) => (
                <tr key={p.id}>
                  <td data-titulo="Nombre"><Link to={`/pacientes/${p.id}`}>{p.nombreCompleto}</Link></td>
                  <td data-titulo="RUT" className="cifras">{mostrarRut(p.rut)}</td>
                  <td data-titulo="Teléfono" className="cifras">{p.telefono}</td>
                  <td data-titulo="Última atención">{p.ultimaAtencion ? mostrarFecha(p.ultimaAtencion) : <span className="tenue">Sin atenciones</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {(paginas > 1 || pagina > 1) && (
        <nav className="paginas" aria-label="Páginas">
          <button type="button" className="boton" disabled={pagina <= 1} onClick={() => setParametros({ pagina: pagina - 1 })}>Anterior</button>
          <span>Página {pagina} de {Math.max(paginas, 1)}</span>
          <button type="button" className="boton" disabled={pagina >= paginas} onClick={() => setParametros({ pagina: pagina + 1 })}>Siguiente</button>
        </nav>
      )}
    </div>
  );
}
