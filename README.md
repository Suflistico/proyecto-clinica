# Sistema web de gestión clínica

Médicos que registran pacientes, fichas y sesiones clínicas. Cada médico ve solo a sus pacientes; el administrador crea las cuentas y no accede a datos clínicos.

Node.js 22, Express 5, React 19 y PostgreSQL.

## Instalar en un computador nuevo

Necesitas Node.js 22 o superior y PostgreSQL 14 o superior iniciado. En la Terminal, dentro de esta carpeta:

```bash
npm run instalar      # descarga las dependencias
npm run preparar      # crea la base de datos, configuracion/.env, las tablas y el administrador
npm run desarrollo    # inicia todo
```

Abre http://127.0.0.1:5173 e ingresa con el administrador que creaste.

`preparar` pide los datos de la cuenta que usas en pgAdmin (normalmente `postgres`). Si instalaste PostgreSQL con Homebrew o Postgres.app, el usuario suele ser el de tu Mac y la contraseña va vacía. Se puede repetir sin perder datos.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run desarrollo` | Inicia backend e interfaz. Se detiene con Ctrl+C |
| `npm run probar` | Ejecuta las pruebas en `clinica_pruebas`, que se vacía cada vez |
| `npm run migrar` | Aplica cambios pendientes de la base de datos |
| `npm run crear-admin` | Crea otro administrador |
| `npm run compilar` | Genera la interfaz para producción |
| `npm run iniciar` | Inicia el servidor, que también entrega la interfaz compilada |
| `npm run respaldar` | Crea un respaldo en `respaldos/` |
| `npm run restaurar -- archivo.dump base_vacia` | Restaura un respaldo en una base vacía |

## Estructura

```
backend/src/
  rutas/          direcciones de la API y rol que exige cada una
  controladores/  leen la solicitud y responden
  servicios/      reglas del sistema
  datos/          todas las consultas a PostgreSQL
  validaciones/   reglas de cada formulario
  autenticacion/  contraseñas, cookie, protección de rutas
  errores/        mensajes y manejo de fallas
backend/pruebas/  pruebas automáticas
backend/scripts/  instalación, migraciones y respaldo
frontend/src/     interfaz (React)
compartido/       validación de RUT usada por ambos
base_de_datos/    migraciones SQL, en orden
configuracion/    variables de entorno (.env no se sube al repositorio)
documentacion/    detalle técnico y avance
```

Más información: [base de datos](documentacion/base-de-datos.md), [producción y respaldo](documentacion/produccion-y-respaldo.md), [avance del plan](documentacion/avance.md).

## Variables de entorno

Están explicadas una por una en `configuracion/.env.ejemplo`.
