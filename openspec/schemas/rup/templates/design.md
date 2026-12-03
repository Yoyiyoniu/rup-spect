# Design

## Approach

<!-- Describe the technical approach for this change. -->
<!-- Example: 
We'll update the document generation scripts in skills/rup-caso-de-uso/scripts/
to support the new UC01-UC10 numbering scheme.
-->

## Implementation Plan

### For Document Generation (.docx)
- Update `skills/rup-caso-de-uso/scripts/generar.py` with new templates
- Modify `assets/ejemplo.json` structure if needed
- Update validation rules in `lint.py`

### For Diagram Generation (.puml)
- Update `skills/rup-*/scripts/generar.py` for diagrams
- Modify PlantUML templates in `scripts/plantuml/`
- Add validation for diagram structure

### For Glossary Generation (.odt)
- Update `skills/rup-glosario/scripts/generar.py`
- Modify templates for new terms
- Add Spanish validation rules

## Files to Create/Modify

<!-- List specific files that need to be created or modified -->
<!-- Example:
- skills/rup-caso-de-uso/scripts/generar.py (modify)
- skills/rup-caso-de-uso/assets/ejemplo.json (modify)
- docs/UCS_Firmar_contratos.docx (create via skill)
- docs/diagramas/dominio.puml (create via script)
-->
