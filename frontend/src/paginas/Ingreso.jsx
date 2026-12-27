import { api } from '../api.js';
import { Campo, obligatorio, useFormulario } from '../componentes/Formulario.jsx';

export function Ingreso({ alEntrar, vencido, usuarioPrevio = '' }) {
  const f = useFormulario({
    inicial: { nombreUsuario: usuarioPrevio, contrasena: '' },
    validar: (v) => ({
      nombreUsuario: obligatorio(v.nombreUsuario, 'Escribe tu usuario.'),
      contrasena: v.contrasena ? undefined : 'Escribe tu contraseña.',
    }),
    enviar: async (datos) => {
      try {
        alEntrar(await api('/acceso', { metodo: 'POST', datos }));
      } catch (error) {
        f.setValores((v) => ({ ...v, contrasena: '' }));
        throw error;
      }
    },
  });
  return (
    <main className="centro" role={vencido ? 'dialog' : undefined} aria-modal={vencido} aria-labelledby="titulo-ingreso">
      <div className="ingreso">
        <h1 id="titulo-ingreso">{vencido ? 'Vuelve a ingresar' : 'Gestión clínica'}</h1>
        <p>{vencido ? 'Tu acceso venció. Lo que estabas escribiendo sigue en la pantalla.' : 'Ingresa con la cuenta que te entregó el administrador.'}</p>
        <form {...f.propiedades}>
          {f.error && <p className="aviso aviso-error" role="alert">{f.error.message}</p>}
          <Campo etiqueta="Usuario" autoComplete="username" autoCapitalize="none" spellCheck="false" autoFocus={!usuarioPrevio} {...f.campo('nombreUsuario')} />
          <Campo etiqueta="Contraseña" type="password" autoComplete="current-password" autoFocus={!!usuarioPrevio} {...f.campo('contrasena')} />
          <button className="boton boton-principal ancho" disabled={f.enviando}>{f.enviando ? 'Ingresando…' : 'Ingresar'}</button>
        </form>
      </div>
    </main>
  );
}
