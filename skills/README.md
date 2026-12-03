# RUPSpec skills for skills.sh

Instala las skills RUP de este repositorio en cualquier agente compatible con [skills.sh](https://skills.sh/):

```bash
npx skills add <propietario>/rub-spect --skill '*' --yes
```

Sustituye `<propietario>` por la cuenta de GitHub cuando el repositorio esté publicado. `--skill '*'` incluye `rup-comun`, la skill con los recursos compartidos. Para instalarlas desde esta copia local:

```bash
npx skills add /home/yoyoz/dev/rub-spect --skill '*' --yes
```

Cada carpeta `rup-*/` contiene una skill instalable. Las nueve skills de documentos y diagramas dependen de `rup-comun/`; instálalas todas o incluye explícitamente `rup-comun` junto con las skills que selecciones.

## Skills incluidas

| Skill | Resultado |
|---|---|
| `rup-caso-de-uso` | Especificación de Caso de Uso en `.docx`. |
| `rup-especificacion-suplementaria` | Especificaciones Suplementarias en `.docx`. |
| `rup-glosario` | Glosario RUP en `.odt`. |
| `rup-diagrama-dominio` | Modelo de clases de dominio en `.puml`. |
| `rup-diagrama-secuencias` | Secuencias y clases de análisis en `.puml`. |
| `rup-diagrama-secuencias-diseno` | Secuencias y clases de diseño en `.puml`. |
| `rup-diagrama-estados` | Diagramas de estados en `.puml`. |
| `rup-diagrama-paquetes` | Diagramas de paquetes en `.puml`. |
| `rup-diagrama-despliegue` | Diagramas de despliegue en `.puml`. |
| `rup-comun` | Recursos compartidos; no genera documentos por sí sola. |

## Requisitos

- Las skills de diagramas usan `python3` y su biblioteca estándar.
- Los generadores de documentos usan `uv`; para generar o convertir documentos también requieren LibreOffice (`soffice`) y `pdftotext`.
- Algunas skills piden aplicar `humanizer` antes de entregar una versión final.

## Uso

Pide al agente una skill por su nombre e indica la fuente y la ruta de salida. Por ejemplo:

```text
Usa rup-diagrama-dominio con docs/fuentes/dominio.json.
Genera el modelo en docs/modelo-dominio/. No inventes datos y ejecuta el validador.
```

Las instrucciones completas y los comandos están en el `SKILL.md` de cada carpeta. Los ejemplos que contienen `.claude/skills/...` suponen una instalación del proyecto en Claude Code; en otro agente, sustituye ese prefijo por la carpeta de skills elegida durante la instalación.

## CLI RUPSpec

Estas skills producen artefactos RUP y no sustituyen la CLI. Para gestionar cambios y trazabilidad con RUPSpec, consulta el `README.md` de la raíz del repositorio.

## Desarrollo

Estas carpetas no se generan desde plantillas de OpenSpec: edita directamente la skill correspondiente y conserva las rutas relativas a `rup-comun/`.

Ejecuta las pruebas compartidas desde `rup-comun/`:

```bash
uv run --with pytest --with python-docx --with lxml python -m pytest tests -q -p no:cacheprovider
```
