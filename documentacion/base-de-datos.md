# Base de datos

```
usuarios ── medicos ── pacientes ── fichas_clinicas ── sesiones_clinicas ── sesiones_versiones
    └── accesos
```

| Tabla | Contenido | Reglas que impone la base |
|---|---|---|
| `usuarios` | Cuenta, contraseña protegida, rol, activo | Usuario único; rol `administrador` o `medico` |
| `medicos` | Nombre del médico | Solo se asocia a un usuario con rol `medico` |
| `pacientes` | Nombre, RUT, teléfono, médico | Médico obligatorio; RUT único **por médico** |
| `fichas_clinicas` | Ficha del paciente | Una por paciente |
| `sesiones_clinicas` | Fecha, evaluación, observaciones, evolución, progresos, información adicional | Ficha y evaluación obligatorias; no se puede borrar |
| `sesiones_versiones` | Contenido anterior de cada edición, con autor y momento | La llena un disparador; no se puede modificar ni borrar |
| `accesos` | Inicios de sesión abiertos | Guarda solo el hash del token |

## Decisiones

- **RUT por médico.** Si fuera único en todo el sistema, el aviso "ya registrado" revelaría que esa persona es paciente de otro médico.
- **Lo ajeno responde "no encontrado".** Un registro de otro médico y uno inexistente dan la misma respuesta.
- **Versiones en la base.** El disparador actúa aunque el cambio no venga del sistema web.
- **Edición simultánea.** Si la misma sesión se editó en otra ventana, se avisa en vez de sobrescribir.

## Cambiar la estructura

Agrega un archivo con el número siguiente en `base_de_datos/migraciones/` (por ejemplo `004_descripcion.sql`) y ejecuta `npm run migrar`. No edites una migración ya aplicada.
