# Trazabilidad y validación

## Identificadores

Cada artefacto Markdown declara un `id` kebab-case estable en su front matter. El título puede cambiar sin romper referencias. Un ID duplicado es un bloqueo y el informe identifica sus ubicaciones.

## Relaciones

El archivo `traceability.yaml` de un cambio contiene:

```yaml
links:
  - from: uc-consultar
    to: vision
    type: deriva-de
    source: propuesta aprobada
  - from: analysis-consultar
    to: uc-consultar
    type: realiza
    source: propuesta aprobada
  - from: design-consultar
    to: analysis-consultar
    type: refina
    source: propuesta aprobada
pending: []
```

Los tipos permitidos son `deriva-de`, `refina`, `realiza` y `verifica`. El origen y el destino deben existir en `rup/artifacts/`.

Para que este ejemplo pase la validación de cobertura, los artefactos referenciados deben existir con sus IDs y tipos correspondientes:

```bash
rupspec validate demo --strict --json
rupspec trace demo --json
```

`trace` devuelve los vínculos resueltos y una cobertura por artefacto. La cadena exigida por el flujo inicial es Visión → UCS → análisis → diseño. Glosario y Suplementarias son opcionales; su ausencia no produce bloqueos.

## Pendientes

```yaml
links: []
pending:
  - description: Actor principal no identificado
    expected-from: entrevista con el usuario
    blocking: true
```

Un pendiente bloqueante impide que el cambio esté listo y que se aplique o archive. El valor `blocking: false` registra una cuestión no bloqueante. No se sustituyen datos ausentes por suposiciones.

Las decisiones se guardan en `decisions.md` con pregunta, alcance o fuente y respuesta. Una respuesta se reutiliza cuando coinciden pregunta y alcance; otro alcance puede necesitar una respuesta diferente.

## Severidades y salida

- `bloqueo`: estructura inválida, ID duplicado, vínculo roto, cobertura incompleta o pendiente bloqueante.
- `aviso`: requiere atención, pero el modo normal permite continuar. El modo estricto devuelve código 1 sin cambiar su severidad.
- `revision-manual`: una persona debe decidir; no se presenta como un fallo automático.

Cada hallazgo incluye `code`, `severity`, `path`, `location` y `message`, ordenados de forma reproducible. La salida JSON contiene `valid` y `findings`.

La herramienta comprueba estructura y relaciones declaradas. No demuestra que el contenido UML o la prosa sean semánticamente correctos.
