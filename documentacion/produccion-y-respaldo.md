# Producción y respaldo

El sistema **todavía no está desplegado**. Esta es la lista para hacerlo.

## Despliegue

1. Servidor con disco cifrado, Node.js 22 y PostgreSQL. PostgreSQL no debe aceptar conexiones desde internet.
2. Copiar el proyecto sin `configuracion/.env`, `respaldos/` ni `node_modules/`.
3. `npm run instalar`, `npm run preparar` y `npm run compilar`.
4. En `configuracion/.env`: `ENTORNO=produccion` y `PROXIES_DE_CONFIANZA=1`.
5. Proxy con HTTPS (Caddy o nginx) que apunte a `127.0.0.1:3000`. Sin HTTPS no se puede ingresar, porque la cookie lo exige.
6. Ejecutar `npm run iniciar` como servicio que se reinicie solo (systemd o pm2), con un usuario sin privilegios.
7. Repetir la prueba completa de la etapa 29 con datos ficticios antes de registrar pacientes.

## Respaldo

- `npm run respaldar` crea `respaldos/clinica_FECHA.dump`. Si no encuentra `pg_dump`, completa `PG_BIN`.
- El archivo contiene datos clínicos **sin cifrar**. Guárdalo solo en un disco cifrado y nunca en una carpeta compartida.
- Propuesta: uno diario automático, con una copia fuera del servidor.

### Restaurar

1. Crear una base vacía cuyo dueño sea `clinica_app`: `CREATE DATABASE clinica_nueva OWNER clinica_app;`
2. `npm run restaurar -- respaldos/archivo.dump clinica_nueva`
3. Cambiar `DATABASE_URL` en `configuracion/.env` y reiniciar.

El comando se niega a escribir sobre una base que ya tenga tablas. Prueba una restauración al menos cada tres meses.

## Normativa (Chile)

Orientación técnica, no asesoría legal. Conviene confirmarla con un abogado antes de usar datos reales.

- Ley 20.584, art. 13: conservar la ficha clínica al menos 15 años. Por eso el sistema no borra sesiones. https://www.bcn.cl/leychile/navegar?idLey=21668
- Decreto 41 de 2012, reglamento sobre fichas clínicas: registros completos, conservación y confidencialidad. https://www.bcn.cl/leychile/navegar?idNorma=1046753
- Ley 21.719 de protección de datos personales: su texto fija la vigencia desde el 1 de diciembre de 2026. Se tramitó un proyecto para aplazarla un año; hay que confirmar su estado. https://www.bcn.cl/balance-legislativo/detalle/ficha_LEY_21719_2024-12-13
