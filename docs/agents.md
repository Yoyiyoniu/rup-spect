# Integración con agentes

Desde un proyecto inicializado con `rupspec init`:

```bash
rupspec agent install opencode
rupspec agent install claude-code
```

Los archivos se instalan dentro del proyecto:

- OpenCode: `.opencode/skills/rupspec-<flujo>/SKILL.md`.
- Claude Code: `.claude/skills/rupspec-<flujo>/SKILL.md`.

Los cuatro flujos son `explore`, `propose`, `apply` y `archive`. Las instrucciones usan `rupspec status <id> --json`, las demás salidas JSON y las validaciones de la CLI como fuente de estado.

## Reglas de las instrucciones

- Explorar no modifica artefactos.
- Proponer sólo produce planeación, aunque la misma petición mencione implementación.
- Aplicar requiere una nueva petición explícita y `rupspec apply <id> --approved`.
- Archivar exige tareas completas. Las instrucciones piden validación estricta, pero la CLI sólo impide el archivo ante bloqueos; los avisos no lo impiden.
- Una ambigüedad que cambia alcance, comportamiento o aceptación requiere aclaración humana.

## Actualización y archivos propios

Cada instalación escribe `rupspec-agent.json` junto al directorio `skills/`, con versión y hashes de los archivos administrados.

Una segunda instalación se detiene para evitar sobrescrituras. Después de revisar los cambios locales:

```bash
rupspec agent install opencode --yes
```

La actualización reemplaza las instrucciones RUPSpec administradas que coinciden con los hashes del manifiesto y conserva otras skills. Si una instrucción fue editada localmente, la operación se detiene incluso con `--yes`; haz una copia o commit y restaura la versión administrada antes de actualizar.

No se instala un SDK de modelos, no se envían artefactos a servicios y no se configura telemetría.
