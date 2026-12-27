import { parseCookie, stringifySetCookie } from 'cookie';
import { entorno } from '../config/entorno.js';

const NOMBRE = 'acceso';
const base = { name: NOMBRE, httpOnly: true, sameSite: 'strict', secure: entorno.produccion, path: '/api' };

export const leerToken = (req) => parseCookie(req.headers.cookie ?? '')[NOMBRE];
// Sin fecha de vencimiento: el navegador la descarta al cerrarse. El servidor controla la vigencia.
export const entregarToken = (res, token) => res.append('Set-Cookie', stringifySetCookie({ ...base, value: token }));
export const borrarToken = (res) => res.append('Set-Cookie', stringifySetCookie({ ...base, value: '', maxAge: 0 }));
