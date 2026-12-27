import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import { useAcceso } from './Acceso.jsx';

/** Carga una ruta de la API. Al volver a ingresar tras un vencimiento, carga de nuevo. */
export function useDatos(ruta) {
  const { ingreso } = useAcceso();
  const [estado, setEstado] = useState({});
  const [vuelta, setVuelta] = useState(0);

  useEffect(() => {
    let vigente = true;
    api(ruta).then(
      (datos) => vigente && setEstado({ ruta, datos }),
      (error) => vigente && setEstado((previo) => ({ ...(previo.ruta === ruta ? previo : { ruta }), error })),
    );
    return () => { vigente = false; };
  }, [ruta, vuelta, ingreso]);

  const recargar = useCallback(() => setVuelta((n) => n + 1), []);
  const actual = estado.ruta === ruta ? estado : {};
  return { datos: actual.datos, error: actual.error, recargar };
}
