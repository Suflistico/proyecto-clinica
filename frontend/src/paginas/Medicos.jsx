import { useState } from 'react';
import { api } from '../api.js';
import { Aviso, Cargando, Confirmacion } from '../componentes/Estados.jsx';
import { Campo, obligatorio, useFormulario } from '../componentes/Formulario.jsx';
import { mostrarMomento } from '../formato.js';
import { useDatos } from '../useDatos.js';

const VACIO = { nombreCompleto: '', nombreUsuario: '', contrasena: '' };

export function Medicos() {
  const { datos: medicos, error, recargar } = useDatos('/medicos');
  const [creado, setCreado] = useState(null);
  return (
    <div className="pagina dos-columnas">
      <section>
        <h1>Médicos</h1>
        {error && <Aviso error={error} alReintentar={recargar} />}
        {!medicos && !error && <Cargando />}
        {medicos?.length === 0 && <p className="vacio">Todavía no hay médicos. Crea la primera cuenta con el formulario.</p>}
        {medicos?.length > 0 && (
          <table className="tabla">
            <thead><tr><th>Nombre</th><th>Usuario</th><th>Cuenta creada</th></tr></thead>
            <tbody>
              {medicos.map((m) => (
                <tr key={m.id}>
                  <td data-titulo="Nombre">{m.nombreCompleto}{!m.activo && <span className="etiqueta">Inactivo</span>}</td>
                  <td data-titulo="Usuario">{m.nombreUsuario}</td>
                  <td data-titulo="Cuenta creada">{mostrarMomento(m.creadoEn)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <section className="hoja">
        <h2>Crear médico</h2>
        {creado && <Confirmacion>Cuenta creada para {creado.nombreCompleto}. Ya puede ingresar con el usuario {creado.nombreUsuario}.</Confirmacion>}
        <CrearMedico alCrear={(m) => { setCreado(m); recargar(); }} alEscribir={() => setCreado(null)} />
      </section>
    </div>
  );
}

function CrearMedico({ alCrear, alEscribir }) {
  const f = useFormulario({
    inicial: VACIO,
    validar: (v) => ({
      nombreCompleto: obligatorio(v.nombreCompleto, 'Escribe el nombre completo.'),
      nombreUsuario: /^[a-z0-9._-]{3,40}$/i.test(v.nombreUsuario.trim()) ? undefined : 'Usa de 3 a 40 letras sin tilde, números, puntos o guiones.',
      contrasena: v.contrasena.length >= 12 ? undefined : 'Usa al menos 12 caracteres.',
    }),
    enviar: async (datos) => {
      const medico = await api('/medicos', { metodo: 'POST', datos });
      f.setValores(VACIO);
      alCrear(medico);
    },
  });
  return (
    <form {...f.propiedades} onInput={alEscribir} autoComplete="off">
      {f.error && <p className="aviso aviso-error" role="alert">{f.error.message}</p>}
      <Campo etiqueta="Nombre completo" {...f.campo('nombreCompleto')} />
      <Campo etiqueta="Usuario" ayuda="Lo usará para ingresar. Por ejemplo: ana.rojas" autoCapitalize="none" spellCheck="false" {...f.campo('nombreUsuario')} />
      <Campo etiqueta="Contraseña" ayuda="Mínimo 12 caracteres. Entrégasela en persona." type="password" autoComplete="new-password" {...f.campo('contrasena')} />
      <button className="boton boton-principal" disabled={f.enviando}>{f.enviando ? 'Creando…' : 'Crear médico'}</button>
    </form>
  );
}
