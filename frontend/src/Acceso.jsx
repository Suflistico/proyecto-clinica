import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, avisarAlVencer } from './api.js';
import { Ingreso } from './paginas/Ingreso.jsx';
import { Aviso, Cargando } from './componentes/Estados.jsx';

const Contexto = createContext(null);
export const useAcceso = () => useContext(Contexto);

export function ProveedorDeAcceso({ children }) {
  const [usuario, setUsuario] = useState(undefined); // undefined: aún no se sabe
  const [vencido, setVencido] = useState(false);
  const [ingreso, setIngreso] = useState(0);
  const [error, setError] = useState(null);

  useEffect(() => {
    api('/acceso').then(setUsuario, (e) => (e.estado === 401 ? setUsuario(null) : setError(e)));
    avisarAlVencer(() => setVencido(true));
  }, []);

  const entrar = useCallback((nuevo) => {
    setUsuario(nuevo);
    setVencido(false);
    setIngreso((n) => n + 1);
  }, []);
  const salir = useCallback(async () => {
    await api('/acceso', { metodo: 'DELETE' });
    setUsuario(null);
    setVencido(false);
  }, []);
  const valor = useMemo(() => ({ usuario, salir, ingreso }), [usuario, salir, ingreso]);

  if (error) return <main className="centro"><Aviso error={error} alReintentar={() => location.reload()} /></main>;
  if (usuario === undefined) return <main className="centro"><Cargando /></main>;
  if (!usuario) return <Ingreso alEntrar={entrar} />;
  return (
    <Contexto value={valor}>
      {/* La pantalla sigue montada debajo: lo escrito no se pierde si el acceso vence. */}
      <div key={usuario.id} inert={vencido}>{children}</div>
      {vencido && <div className="velo"><Ingreso alEntrar={entrar} vencido usuarioPrevio={usuario.nombreUsuario} /></div>}
    </Contexto>
  );
}
