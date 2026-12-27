import { crearApp } from '../src/app.js';
import { entorno } from '../src/config/entorno.js';
import { conectar, consultar, desconectar } from '../src/datos/conexion.js';
import { crearAdministrador, crearMedico } from '../src/servicios/usuarios.servicio.js';
import { migrar } from '../scripts/migraciones.js';

export const CLAVE = 'una-clave-de-prueba-1';

export async function prepararBase() {
  const url = entorno.urlBaseDePruebas;
  if (!url) throw new Error('Falta DATABASE_URL_PRUEBAS en configuracion/.env.');
  // Las pruebas borran todo: esta comprobación protege la base real.
  if (!new URL(url).pathname.endsWith('_pruebas')) throw new Error('La base de pruebas debe terminar en "_pruebas".');
  await migrar(url);
  conectar(url);
  await consultar('TRUNCATE usuarios, medicos, pacientes, fichas_clinicas, sesiones_clinicas, sesiones_versiones, accesos');
}

export async function iniciarSistema() {
  await prepararBase();
  await crearAdministrador({ nombreUsuario: 'admin', contrasena: CLAVE });
  const servidor = crearApp().listen(0, '127.0.0.1');
  await new Promise((listo) => servidor.once('listening', listo));
  const base = `http://127.0.0.1:${servidor.address().port}`;
  return {
    base,
    cliente: () => new Cliente(base),
    async ingresarComo(nombreUsuario) {
      const cliente = new Cliente(base);
      const r = await cliente.post('/acceso', { nombreUsuario, contrasena: CLAVE });
      if (r.estado !== 201) throw new Error(`No se pudo ingresar como ${nombreUsuario}: ${r.estado}`);
      return cliente;
    },
    async medico(nombreUsuario) {
      await crearMedico({ nombreCompleto: `Médico ${nombreUsuario}`, nombreUsuario, contrasena: CLAVE });
      return this.ingresarComo(nombreUsuario);
    },
    async detener() {
      servidor.closeAllConnections();
      await new Promise((listo) => servidor.close(listo));
      await desconectar();
    },
  };
}

/** Navegador mínimo: recuerda la cookie de acceso. */
class Cliente {
  cookie = '';
  constructor(base) { this.base = base; }

  async pedir(metodo, ruta, cuerpo, cabeceras = {}) {
    const respuesta = await fetch(`${this.base}/api${ruta}`, {
      method: metodo,
      headers: {
        'X-Solicitud': 'gestion-clinica', cookie: this.cookie,
        ...(cuerpo !== undefined && { 'Content-Type': 'application/json' }), ...cabeceras,
      },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
    const nueva = respuesta.headers.get('set-cookie');
    if (nueva) this.cookie = nueva.split(';')[0];
    const texto = await respuesta.text();
    return { estado: respuesta.status, datos: texto ? JSON.parse(texto) : null, texto, cabeceras: respuesta.headers };
  }
  get(ruta) { return this.pedir('GET', ruta); }
  post(ruta, cuerpo) { return this.pedir('POST', ruta, cuerpo); }
  put(ruta, cuerpo) { return this.pedir('PUT', ruta, cuerpo); }
  borrar(ruta) { return this.pedir('DELETE', ruta); }
}
