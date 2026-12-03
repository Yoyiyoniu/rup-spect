# RUPSpec

RUPSpec es una CLI local para planificar cambios y mantener trazabilidad explícita entre artefactos RUP. El directorio de distribución se llama `rub-spect`; el paquete y el comando se llaman `rupspec`.

## Alcance del MVP

- Inicializa un espacio `rup/` versionable con Markdown y YAML.
- Gestiona propuesta, tareas, aplicación y archivo de cambios.
- Comprueba estructura, vínculos y pendientes entre Visión, casos de uso, análisis y diseño.
- Instala instrucciones para OpenCode y Claude Code.

RUPSpec **no es compatible con OpenSpec**, no es un fork y no comparte sus comandos o formatos. Tampoco implementa todas las fases, iteraciones y disciplinas de RUP.

La herramienta valida metadatos y relaciones declaradas. No analiza la semántica de documentos `.docx`, `.odt` o `.puml`, no certifica la calidad metodológica y no genera código por sí misma. No incluye servicios remotos, autenticación ni telemetría.

## Requisitos e instalación

- Node.js 22 o superior.
- pnpm 10.34.5 para desarrollo; la versión está fijada en `package.json`.

```bash
pnpm install --frozen-lockfile
pnpm build
```

## Uso local

```bash
node dist/src/cli.js --help
node dist/src/cli.js init --directory /ruta/al/proyecto
```

También puedes generar un paquete con `npm pack` e instalar el `.tgz` en otro proyecto; el binario instalado se llama `rupspec`.

## Desarrollo

```bash
pnpm lint
pnpm test
```

Las pruebas ejecutan la CLI compilada en directorios temporales. La publicación del paquete no forma parte del MVP local.

## Documentación

- `docs/workspace.md`: estructura del espacio y tipos de artefactos.
- `docs/traceability.md`: identificadores, relaciones, pendientes y validación.
- `docs/workflow.md`: propuesta, aplicación y archivo.
- `docs/agents.md`: integración con agentes.
- `skills/README.md`: instalación y uso de las nueve skills RUP y sus recursos compartidos mediante skills.sh.
- `examples/minimal/README.md`: recorrido completo con datos ficticios.
