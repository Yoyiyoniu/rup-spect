# Proposal

## Why

<!-- Explain the motivation for this change. What problem does this solve? Why now? -->
<!-- Example: We need to improve the Use Case specification process because... -->

## What Changes

<!-- Describe what will change. Be specific about new capabilities, modifications, or removals. -->
<!-- Example: 
- Add support for UC01-Firmar contratos
- Update domain diagram to include new entities
- Modify sequence diagrams for new workflows
-->

## Capabilities

### New Capabilities
<!-- Capabilities being introduced. Name each capability for a cohesive system
     behavior that can own related requirements as the system evolves. Do not name
     implementation tasks or proposal sections. Avoid broad catch-all names. Use
     kebab-case for path segments you introduce (e.g., user-auth or identity/user-auth)
     that follow the project's existing spec organization. Each creates
     specs/<capability-path>/spec.md. -->
<!-- Example:
- rup-use-case-uc01: Use Case specification for contract signing (UC01)
- rup-domain-model-v2: Updated domain model with new entities
-->

### Modified Capabilities
<!-- Existing capabilities whose REQUIREMENTS are changing (not just implementation).
     Only list here if spec-level behavior changes. Each needs a delta spec file.
     Use the exact existing path under openspec/specs/. Leave empty if no requirement
     changes. A change with no capabilities at all (pure refactor, tooling, docs)
     must set `skip_specs: true` in its .openspec.yaml - openspec validate rejects
     a zero-delta change without that marker. Do not invent a requirement just to
     satisfy validation. -->
<!-- Example:
- rup-use-case-uc01: Add new scenarios for contract validation
-->

## Impact

<!-- Affected code, APIs, dependencies, systems -->
<!-- Example:
- Documents: docs/UCS_Firmar_contratos.docx
- Diagrams: docs/diagramas/dominio.puml
- Skills: skills/rup-caso-de-uso/, skills/rup-diagrama-dominio/
-->

## RUP-Specific Notes

- Use `.docx` for Use Case specifications
- Use `.puml` for all diagram types (domain, sequence, state, package, deployment)
- Use `.odt` for glossaries
- Document generation follows patterns in `skills/rup-*/scripts/`
