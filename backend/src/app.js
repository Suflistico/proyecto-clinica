import { existsSync } from 'node:fs';
import express from 'express';
import helmet from 'helmet';
import { entorno, RAIZ } from './config/entorno.js';
import { manejarErrores } from './errores/manejador.js';
import { crearRutas } from './rutas/index.js';

export function crearApp() {
  const app = express();
  app.set('trust proxy', entorno.proxies);
  app.use(helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"], imgSrc: ["'self'", 'data:'], fontSrc: ["'self'"],
        objectSrc: ["'none'"], baseUri: ["'none'"], formAction: ["'self'"], frameAncestors: ["'none'"],
      },
    },
    strictTransportSecurity: entorno.produccion,
  }));

  // Los datos clínicos no deben quedar en la caché del navegador ni de un proxy.
  app.use('/api', (_req, res, siguiente) => { res.set('Cache-Control', 'no-store'); siguiente(); });
  app.use('/api', express.json({ limit: '500kb' }), crearRutas());

  const interfaz = `${RAIZ}frontend/dist`;
  if (existsSync(interfaz)) {
    app.use(express.static(interfaz));
    app.get('/{*ruta}', (_req, res) => res.sendFile('index.html', { root: interfaz }));
  }
  app.use(manejarErrores);
  return app;
}
