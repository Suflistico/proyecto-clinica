import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Link, Navigate, Outlet, RouterProvider } from 'react-router';
import '@fontsource-variable/atkinson-hyperlegible-next';
import './estilos.css';
import { ProveedorDeAcceso, useAcceso } from './Acceso.jsx';
import { Marco } from './componentes/Marco.jsx';
import { Ficha, FichaInicio } from './paginas/Ficha.jsx';
import { Medicos } from './paginas/Medicos.jsx';
import { Paciente } from './paginas/Paciente.jsx';
import { PacienteNuevo } from './paginas/PacienteNuevo.jsx';
import { Pacientes } from './paginas/Pacientes.jsx';
import { Sesion } from './paginas/Sesion.jsx';
import { SesionEditar, SesionNueva } from './paginas/SesionFormulario.jsx';

const Inicio = () => <Navigate replace to={useAcceso().usuario.rol === 'administrador' ? '/medicos' : '/pacientes'} />;
// Solo ordena la navegación. El permiso real lo comprueba siempre el servidor.
const SoloRol = ({ rol }) => (useAcceso().usuario.rol === rol ? <Outlet /> : <Inicio />);
const Inexistente = () => <div className="pagina"><h1>Esta página no existe</h1><p><Link to="/">Ir al inicio</Link></p></div>;
const Falla = () => <main className="centro"><div className="aviso aviso-error"><p>La pantalla dejó de funcionar.</p><button className="boton" onClick={() => location.reload()}>Volver a cargar</button></div></main>;

const rutas = createBrowserRouter([{
  element: <ProveedorDeAcceso><Marco /></ProveedorDeAcceso>,
  errorElement: <Falla />,
  children: [
    { path: '/', element: <Inicio /> },
    { element: <SoloRol rol="administrador" />, children: [{ path: '/medicos', element: <Medicos /> }] },
    {
      element: <SoloRol rol="medico" />,
      children: [
        { path: '/pacientes', element: <Pacientes /> },
        { path: '/pacientes/nuevo', element: <PacienteNuevo /> },
        { path: '/pacientes/:pacienteId', element: <Paciente /> },
        {
          path: '/fichas/:fichaId',
          element: <Ficha />,
          children: [
            { index: true, element: <FichaInicio /> },
            { path: 'sesiones/nueva', element: <SesionNueva /> },
            { path: 'sesiones/:sesionId', element: <Sesion /> },
            { path: 'sesiones/:sesionId/editar', element: <SesionEditar /> },
          ],
        },
      ],
    },
    { path: '*', element: <Inexistente /> },
  ],
}]);

createRoot(document.getElementById('raiz')).render(<StrictMode><RouterProvider router={rutas} /></StrictMode>);
