// Inicia el backend y la interfaz juntos. Se detienen con Ctrl+C.
import { spawn } from 'node:child_process';
import { RAIZ } from '../src/config/entorno.js';

const procesos = [
  spawn(process.execPath, ['--watch', 'backend/src/servidor.js'], { cwd: RAIZ, stdio: 'inherit' }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js'], { cwd: `${RAIZ}frontend`, stdio: 'inherit' }),
];
const detener = () => procesos.forEach((p) => p.kill());
for (const proceso of procesos) proceso.on('exit', detener);
process.on('SIGINT', detener);
process.on('SIGTERM', detener);
