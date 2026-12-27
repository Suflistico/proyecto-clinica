import { useId, useRef, useState } from 'react';
import { ErrorDeApi } from '../api.js';

export function Campo({ etiqueta, ayuda, error, multilinea, opcional, ...resto }) {
  const id = useId();
  const Entrada = multilinea ? 'textarea' : 'input';
  const notas = [ayuda && `${id}-ayuda`, error && `${id}-error`].filter(Boolean).join(' ');
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}{opcional && <span className="tenue"> (opcional)</span>}</label>
      {ayuda && <p className="ayuda" id={`${id}-ayuda`}>{ayuda}</p>}
      <Entrada id={id} aria-invalid={error ? true : undefined} aria-describedby={notas || undefined} {...resto} />
      {error && <p className="error-campo" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

/**
 * Estado de un formulario: valores, errores por campo y envío.
 * `validar` devuelve { campo: mensaje }; el servidor vuelve a validar siempre.
 */
export function useFormulario({ inicial, validar, enviar }) {
  const [valores, setValores] = useState(inicial);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const formulario = useRef(null);

  const mostrarErrores = (campos) => {
    setErrores(campos);
    requestAnimationFrame(() => formulario.current?.querySelector('[aria-invalid]')?.focus());
  };

  async function alEnviar(evento) {
    evento.preventDefault();
    if (enviando) return;
    setError(null);
    const locales = Object.fromEntries(Object.entries(validar?.(valores) ?? {}).filter(([, m]) => m));
    mostrarErrores(locales);
    if (Object.keys(locales).length) return;
    setEnviando(true);
    try {
      await enviar(valores);
    } catch (e) {
      if (!(e instanceof ErrorDeApi)) throw e;
      if (Object.keys(e.campos).length) mostrarErrores(e.campos);
      else setError(e);
    } finally {
      setEnviando(false);
    }
  }

  const campo = (name) => ({
    name,
    value: valores[name],
    error: errores[name],
    onChange: ({ target }) => {
      setValores((v) => ({ ...v, [name]: target.value }));
      setErrores(({ [name]: _, ...otros }) => otros);
    },
  });
  return { campo, valores, setValores, error, enviando, propiedades: { ref: formulario, onSubmit: alEnviar, noValidate: true } };
}

export const obligatorio = (valor, mensaje) => (valor.trim() ? undefined : mensaje);
