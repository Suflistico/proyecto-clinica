import { Link, useNavigate } from 'react-router';
import { normalizarRut } from '../../../compartido/rut.js';
import { api } from '../api.js';
import { Campo, obligatorio, useFormulario } from '../componentes/Formulario.jsx';

export function PacienteNuevo() {
  const navegar = useNavigate();
  const f = useFormulario({
    inicial: { nombreCompleto: '', rut: '', telefono: '' },
    validar: (v) => ({
      nombreCompleto: obligatorio(v.nombreCompleto, 'Escribe el nombre completo.'),
      rut: obligatorio(v.rut, 'Escribe el RUT.')
        ?? (normalizarRut(v.rut) ? undefined : 'El RUT no es válido. Revisa los números y el dígito verificador.'),
      telefono: obligatorio(v.telefono, 'Escribe el teléfono.'),
    }),
    enviar: async (datos) => {
      const paciente = await api('/pacientes', { metodo: 'POST', datos });
      navegar(`/pacientes/${paciente.id}`, { replace: true, state: { registrado: true } });
    },
  });
  return (
    <div className="pagina angosta">
      <h1>Nuevo paciente</h1>
      <form className="hoja" {...f.propiedades} autoComplete="off">
        {f.error && <p className="aviso aviso-error" role="alert">{f.error.message}</p>}
        <Campo etiqueta="Nombre completo" autoFocus {...f.campo('nombreCompleto')} />
        <Campo etiqueta="RUT" ayuda="Con dígito verificador. Por ejemplo: 12.345.678-5" spellCheck="false" {...f.campo('rut')} />
        <Campo etiqueta="Teléfono" type="tel" ayuda="Por ejemplo: +56 9 1234 5678" {...f.campo('telefono')} />
        <div className="acciones">
          <button className="boton boton-principal" disabled={f.enviando}>{f.enviando ? 'Registrando…' : 'Registrar paciente'}</button>
          <Link className="boton" to="/pacientes">Cancelar</Link>
        </div>
      </form>
    </div>
  );
}
