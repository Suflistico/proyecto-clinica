# Avance del plan de codificación

Al 26 de diciembre de 2026.

| Etapas | Estado |
|---|---|
| 1 a 7: proyecto, base de datos, conexión, backend, usuarios, autenticación, roles | Listo |
| 8 a 14: administrador, pacientes, privacidad, fichas, sesiones, historial, edición | Listo |
| 15 a 19: validaciones, errores, interfaz, integración, seguridad | Listo |
| 20 a 24: pruebas | Listo: 29 automáticas y un recorrido de la interfaz en Chrome, escritorio y celular |
| 25: corrección y estabilización | Pendiente de la revisión de la clínica |
| 26, 28 y 29: producción, despliegue y prueba final | Pendiente: falta elegir servidor y dominio |
| 27: respaldo | Comandos listos y restauración probada. Falta definir lugar y periodicidad |
| 30: documentación | Listo |

Hitos 1, 2 y 3 alcanzados. El hito final requiere el despliegue y los respaldos programados.

## Agregado respecto del plan

- Versiones anteriores de cada sesión editada (aprobado).
- Buscador y páginas en el listado de pacientes.

## No está en el plan y conviene decidir antes de usar datos reales

- Cambio de contraseña por el propio médico. Hoy la define el administrador y por lo tanto la conoce.
- Desactivar cuentas y recuperar contraseñas desde el panel. La base ya distingue cuentas activas.
- Corregir nombre, RUT o teléfono de un paciente.
- Pacientes sin RUT, por ejemplo extranjeros con pasaporte. Hoy el RUT es obligatorio.
- Registro de quién consultó cada ficha.
