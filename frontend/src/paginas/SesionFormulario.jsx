import { useEffect, useRef } from 'react';
import { Link, useBlocker, useNavigate, useOutletContext, useParams } from 'react-router';
import { api } from '../api.js';
import { Aviso, Cargando } from '../componentes/Estados.jsx';
import { Campo, obligatorio, useFormulario } from '../componentes/Formulario.jsx';
import { hoy } from '../formato.js';
import { useDatos } from '../useDatos.js';
import { CAMPOS } from './campos-sesion.js';

const VACIA = { fechaAtencion: '', evaluacion: '', observaciones: '', evolucion: '', progresos: '', informacionAdicional: '' };

export const SesionNueva = () => <Formulario titulo="Nueva sesión" inicial={{ ...VACIA, fechaAtencion: hoy() }} />;

export function SesionEditar() {
  const { fichaId } = useOutletContext();
  const { sesionId } = useParams();
  const { datos, error, recargar } = useDatos(`/fichas/${fichaId}/sesiones/${sesionId}`);
  if (error && !datos) return <Aviso error={error} alReintentar={recargar} />;
  if (!datos) return <Cargando />;
  const inicial = Object.fromEntries(Object.keys(VACIA).map((campo) => [campo, datos[campo]]));
  return <Formulario key={datos.id} titulo="Editar sesión" inicial={inicial} sesion={datos} />;
}

function Formulario({ titulo, inicial, sesion }) {
  const { fichaId, actualizarHistorial } = useOutletContext();
  const navegar = useNavigate();
  const guardada = useRef(false);
  // Se fijan al abrir: una recarga posterior no debe cambiar la versión que se está editando.
  const original = useRef({ inicial, version: sesion?.version }).current;
  const base = `/fichas/${fichaId}/sesiones`;
  const f = useFormulario({
    inicial,
    validar: (v) => ({
      fechaAtencion: !v.fechaAtencion ? 'Indica la fecha de atención.' : v.fechaAtencion > hoy() ? 'La fecha de atención no puede ser futura.' : undefined,
      evaluacion: obligatorio(v.evaluacion, 'Escribe la evaluación.'),
    }),
    enviar: async (datos) => {
      const resultado = sesion
        ? await api(`${base}/${sesion.id}`, { metodo: 'PUT', datos: { ...datos, version: original.version } })
        : await api(base, { metodo: 'POST', datos });
      guardada.current = true;
      actualizarHistorial();
      navegar(`${base}/${resultado.id}`, { replace: true, state: { guardada: true } });
    },
  });
  const conCambios = Object.keys(VACIA).some((campo) => f.valores[campo] !== original.inicial[campo]);
  const bloqueo = useBlocker(() => conCambios && !guardada.current);
  useEffect(() => {
    if (!conCambios) return undefined;
    const avisar = (evento) => evento.preventDefault();
    addEventListener('beforeunload', avisar);
    return () => removeEventListener('beforeunload', avisar);
  }, [conCambios]);

  return (
    <form {...f.propiedades} autoComplete="off">
      <h2>{titulo}</h2>
      {f.error && <p className="aviso aviso-error" role="alert">{f.error.message}</p>}
      <div className="campo-fecha"><Campo etiqueta="Fecha de atención" type="date" min="1900-01-01" max={hoy()} {...f.campo('fechaAtencion')} /></div>
      {CAMPOS.map(([campo, etiqueta]) => (
        <Campo key={campo} etiqueta={etiqueta} multilinea opcional={campo !== 'evaluacion'} rows={campo === 'evaluacion' ? 5 : 3} maxLength={20000} {...f.campo(campo)} />
      ))}
      <div className="acciones">
        <button className="boton boton-principal" disabled={f.enviando}>{f.enviando ? 'Guardando…' : 'Guardar sesión'}</button>
        <Link className="boton" to={sesion ? `${base}/${sesion.id}` : `/fichas/${fichaId}`}>Cancelar</Link>
      </div>
      {bloqueo.state === 'blocked' && <DescartarCambios alSeguir={() => bloqueo.reset()} alDescartar={() => bloqueo.proceed()} />}
    </form>
  );
}

function DescartarCambios({ alSeguir, alDescartar }) {
  const dialogo = useRef(null);
  useEffect(() => { dialogo.current.showModal(); }, []);
  return (
    <dialog ref={dialogo} onCancel={alSeguir} aria-labelledby="titulo-descartar">
      <h2 id="titulo-descartar">Hay cambios sin guardar</h2>
      <p>Si sales ahora, se perderá lo que escribiste en esta sesión.</p>
      <div className="acciones">
        <button type="button" className="boton boton-principal" onClick={alSeguir}>Seguir escribiendo</button>
        <button type="button" className="boton boton-peligro" onClick={alDescartar}>Salir sin guardar</button>
      </div>
    </dialog>
  );
}
