# Ejemplo ficticio: consulta de un libro

Este ejemplo no representa un proyecto real ni aporta requisitos de producción. Sirve para probar la cadena Visión → UCS → análisis → diseño sin servicios de red.

Con `rupspec` disponible en `PATH`:

```bash
rupspec init --directory ./demo
cp -R examples/minimal/artifacts/. ./demo/rup/artifacts/
cd demo
rupspec new change ejemplo-consulta
```

Completa los archivos iniciales y ejecuta el recorrido desde esa raíz:

```bash
cp ../examples/minimal/change/proposal.md rup/changes/ejemplo-consulta/proposal.md
cp ../examples/minimal/change/traceability.yaml rup/changes/ejemplo-consulta/traceability.yaml
cp ../examples/minimal/change/tasks.md rup/changes/ejemplo-consulta/tasks.md
cp ../examples/minimal/change/change.yaml rup/changes/ejemplo-consulta/change.yaml
cp ../examples/minimal/change/deltas/*.md rup/changes/ejemplo-consulta/deltas/

rupspec status ejemplo-consulta --json
rupspec trace ejemplo-consulta --json
rupspec validate ejemplo-consulta --strict --json
rupspec apply ejemplo-consulta --approved
rupspec task ejemplo-consulta 1.1 --done
rupspec archive ejemplo-consulta
rupspec list --changes --json
```

El cambio termina en `rup/changes/archive/YYYY-MM-DD-ejemplo-consulta/`. Los documentos usan nombres e IDs ficticios y la matriz enlaza `vision`, `uc-consultar-libro`, `analysis-consultar-libro` y `design-consultar-libro`.
