# Espacio de trabajo

Desde la raíz de un proyecto con RUPSpec compilado y disponible en `PATH`:

```bash
rupspec init
rupspec list --json
```

Para elegir otro directorio vacío:

```bash
rupspec init --directory /ruta/al/proyecto
```

La segunda inicialización no reemplaza archivos. Los demás comandos localizan `rup/` desde el directorio actual y sus ascendientes.

## Estructura

```text
rup/
  config.yaml
  artifacts/
    vision.md
    use-cases/
    glossary.md
    supplementary.md
    analysis/
    design/
  changes/
    archive/
  flows/rup-lite.yaml
  templates/
```

- `artifacts/`: documentos vigentes. Cada Markdown tiene `id`, `type`, `title` y `status` en front matter.
- `changes/`: propuestas activas e historial archivado.
- `flows/rup-lite.yaml`: artefactos de planeación, dependencias, tipos RUP y requisito de aplicación.
- `templates/`: estructuras con marcadores `[PENDIENTE: ...]`; no contienen requisitos inventados.

## Tipos iniciales

| Tipo | Contenido |
|---|---|
| `vision` | Necesidades, alcance, actores y características. |
| `use-case` | Actores, precondiciones, flujos y postcondiciones de una UCS. |
| `glossary` | Términos compartidos del dominio. |
| `supplementary` | Requisitos no funcionales verificables. |
| `analysis` | Realización de análisis asociada a una UCS. |
| `design` | Realización de diseño derivada del análisis. |

El flujo declara qué relaciones exige. La presencia de una plantilla opcional no obliga a producir ese artefacto en cada cambio.

## Inventario

```bash
rupspec list
rupspec list --artifacts --json
rupspec list --changes --json
```

La salida JSON contiene `root`, `flow`, `artifacts` y `changes`; un filtro deja la otra colección vacía. Los cambios incluyen `state` y `progress.complete/total`. Los datos van a stdout y los diagnósticos a stderr.
