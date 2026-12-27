import { crearApp } from './app.js';
import { entorno } from './config/entorno.js';
import { conectar, consultar, desconectar } from './datos/conexion.js';

try {
  conectar();
  await consultar('SELECT 1 FROM usuarios LIMIT 1');
} catch (error) {
  console.error(error.code === '42P01'
    ? 'La base de datos no tiene las tablas. Ejecuta "npm run migrar".'
    : `No se pudo conectar con PostgreSQL (${error.code ?? error.message}). Revisa que esté iniciado y configuracion/.env.`);
  process.exit(1);
}

const servidor = crearApp().listen(entorno.puerto, entorno.direccion, (error) => {
  if (error) {
    console.error(error.code === 'EADDRINUSE' ? `El puerto ${entorno.puerto} ya está en uso. Cambia PUERTO en configuracion/.env.` : error.message);
    process.exit(1);
  }
  console.log(`Servidor listo en http://localhost:${entorno.puerto}`);
});

for (const senal of ['SIGINT', 'SIGTERM']) {
  process.on(senal, () => {
    servidor.close(() => desconectar().finally(() => process.exit(0)));
    servidor.closeIdleConnections();
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
