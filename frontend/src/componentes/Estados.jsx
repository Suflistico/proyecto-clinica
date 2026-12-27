export const Cargando = () => <p className="cargando" role="status">Cargando…</p>;

export function Aviso({ error, alReintentar }) {
  return (
    <div className="aviso aviso-error" role="alert">
      <p>{error.message}</p>
      {alReintentar && error.estado !== 404 && <button type="button" className="boton" onClick={alReintentar}>Reintentar</button>}
    </div>
  );
}

export const Confirmacion = ({ children }) => <p className="aviso aviso-exito" role="status">{children}</p>;
