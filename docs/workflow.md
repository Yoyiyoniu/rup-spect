# Flujo de cambios

## 1. Proponer

```bash
rupspec new change agregar-consulta
rupspec instructions proposal --change agregar-consulta --json
rupspec instructions deltas --change agregar-consulta --json
rupspec instructions traceability --change agregar-consulta --json
rupspec instructions tasks --change agregar-consulta --json
```

La CLI crea estructura y marcadores; una persona o un agente redacta el contenido. `proposal.md` explica propósito y alcance. `deltas/` contiene los documentos resultantes que se aplicarán al archivo. `traceability.yaml` registra relaciones entre documentos que ya están en `artifacts/`; los IDs que sólo aparecen en deltas todavía no se resuelven. `tasks.md` contiene actividades verificables.

`change.yaml` identifica cada delta y su destino:

```yaml
version: 1
id: agregar-consulta
flow: rup-lite
state: draft
approved: false
affectedArtifacts:
  - type: vision
    delta: deltas/vision.md
    target: artifacts/vision.md
```

## 2. Revisar el estado

```bash
rupspec status agregar-consulta --json
rupspec validate agregar-consulta --strict --json
rupspec trace agregar-consulta --json
```

Un cambio está `ready` cuando todos los artefactos obligatorios del grafo están redactados y no existen bloqueos. Un `tasks.md` presente no sustituye propuesta, deltas o trazabilidad.

## 3. Autorizar y ejecutar

La aplicación requiere una autorización posterior y explícita:

```bash
rupspec apply agregar-consulta --approved
rupspec task agregar-consulta 1.1 --done
rupspec task agregar-consulta 1.2 --done
```

El estado pasa a `applying`; al terminar todas las tareas se consulta como `applied`. El progreso queda guardado y puede reanudarse. Estos comandos no ejecutan scripts ni alteran los artefactos vigentes.

## 4. Archivar

```bash
rupspec validate agregar-consulta --strict --json
rupspec archive agregar-consulta
```

El archivo exige estado `applied`, tareas completadas y validación sin bloqueos. Copia cada delta a su destino declarado y mueve el cambio completo a `changes/archive/YYYY-MM-DD-ID/`, con `state: archived`.

## Recuperación y límites

Antes de escribir se preparan deltas e historial en un directorio temporal y se respaldan los destinos existentes. Si una escritura falla, el proceso restaura los archivos movidos y el cambio activo.

Esta protección cubre errores durante la operación, no todos los cortes de energía ni fallos del sistema de archivos. Mantén el espacio bajo Git, revisa los diffs y crea un commit antes de archivar. No hay concurrencia, ramas automáticas ni despliegue remoto.
