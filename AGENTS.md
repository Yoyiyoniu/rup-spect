# Agent Instructions: RUPSpec

This file contains instructions for AI coding agents working on the RUPSpec project.

## Quick Start

- **RUPSpec Plugin**: Generate RUP documents (`.docx`, `.puml`, `.odt`) → see `skills/` folder
- **OpenSpec (optional)**: Planning with specs → see `openspec/` folder
- **Your CLI**: RUPSpec changes and validation → use `rupspec` command

---

## RUPSpec Skills

**Location**: `skills/rup-*/SKILL.md`

**When to use**:
- Generate RUP documents (Use Case Specs, Domain Diagrams, Sequence Diagrams, etc.)
- Validate content with Spanish linter
- Apply `humanizer` before final delivery

**Available skills**:

| Skill | Output Format | Purpose |
|-------|---------------|---------|
| `rup-caso-de-uso` | `.docx` | Use Case Specification |
| `rup-especificacion-suplementaria` | `.docx` | Supplementary Specification |
| `rup-glosario` | `.odt` | Glossary |
| `rup-diagrama-dominio` | `.puml` | Domain Model (Class Diagram) |
| `rup-diagrama-secuencias` | `.puml` | Sequence Diagram (Analysis) |
| `rup-diagrama-secuencias-diseno` | `.puml` | Sequence Diagram (Design) |
| `rup-diagrama-estados` | `.puml` | State Diagram |
| `rup-diagrama-paquetes` | `.puml` | Package Diagram |
| `rup-diagrama-desplegamiento` | `.puml` | Deployment Diagram |

**Requirements**:
- Python 3 with standard library (for diagram generation)
- `uv` for running scripts
- LibreOffice (`soffice`) and `pdftotext` for document generation

**Example usage**:
```
Usa rup-caso-de-uso con docs/fuentes/dominio.json.
Genera el modelo en docs/modelo-dominio/. No inventes datos y ejecuta el validador.
```

**Rules**:
- No data is invented - actors, rules, figures, norms, authors, and dates come from the user or their documents
- Every edit must be confirmed with the user (date, version, description, author)
- `humanizer` is mandatory before final delivery
- Check `references/negative-prompt.md` for what NOT to write

---

## OpenSpec (Optional)

**Location**: `openspec/` (only if created)

This is an optional feature. Use only if you need:
- Spec-driven development workflow
- Full traceability between artifacts
- OpenSpec compatibility (30+ agent tools)

**Files**:
- `openspec/config.yaml` - Configuration
- `openspec/schemas/rup/` - Custom RUP schema (if created)

**Note**: RUPSpec works perfectly without OpenSpec. Use OpenSpec only if specifically needed.

---

## Your CLI (rupspec)

**Location**: `bin/rupspec` or installed npm package

**Commands**:
```bash
rupspec init                    # Initialize RUP workspace
rupspec agent install opencode  # Install agent skills
rupspec agent install claude-code
rupspec list                    # List artifacts and changes
rupspec validate                # Validate workspace or change
rupspec new change <id>         # Create a new change
rupspec status <id>             # Get change status
rupspec apply <id>              # Apply a change
rupspec archive <id>            # Archive a completed change
rupspec instructions <item> --change <id> --json  # Get instructions
```

**Example workflow**:
```bash
rupspec init
rupspec new change add-uc01
rupspec instructions proposal --change add-uc01 --json
# ... work with files ...
rupspec validate add-uc01
rupspec apply add-uc01 --approved
rupspec archive add-uc01
```

---

## Agent Skills (installed in .opencode/)

When you run `rupspec agent install opencode`, the following skills are created:

| Skill | Purpose |
|-------|---------|
| `/rupspec:propose` | Create a change proposal (planning only) |
| `/rupspec:apply` | Implement a validated change |
| `/rupspec:archive` | Archive a completed change |
| `/rupspec:explore` | Read and ask questions (no changes) |

**Claude Code**: `rupspec agent install claude-code` installs the same skills in `.claude/skills/`. Invoke them with a hyphen: `/rupspec-propose add-uc01`. Claude only runs `/rupspec-apply` and `/rupspec-archive` when you type them yourself. `.claude/CLAUDE.md` imports this file.

**Usage in chat**:
```
/rupspec:propose add-dark-mode
# Agent creates change and asks for proposal content

/rupspec:apply add-dark-mode
# Agent implements the change
```

**Note**: These skills call your CLI internally (`rupspec` commands). Your CLI is the source of truth.

---

## Mixed Workflow: Planning + Generation

### Option 1: CLI only
```
User: rupspec new change add-uc01
User: (edits files manually)
User: rupspec apply add-uc01 --approved
User: rupspec archive add-uc01
```

### Option 2: Agent + CLI
```
User: /rupspec:propose add-uc01
Agent: Creates change, asks for proposal content

User: (edits files manually or via rup-* skills)
User: rupspec validate add-uc01
User: /rupspec:apply add-uc01
Agent: Implements tasks
```

### Option 3: Agent only (with skills)
```
User: /rupspec:propose add-uc01
Agent: Creates proposal in rup/changes/add-uc01/

User: /rup-caso-de-uso (uses skill)
Agent: Generates docs/fuentes/UCS_Firmar contratos.docx

User: /rupspec:archive add-uc01
Agent: Archives change
```

---

## Diagram Organization (SGPM reference)

In projects like SGPM, diagrams are organized by type in separate folders:

```
docs/
├── state-diagrams/        # State diagrams (DE_*)
│   ├── DE Cita.puml/png
│   ├── DE Cobro.puml/png
│   └── ...
├── sequence-diagrams/     # Sequence diagrams (DS_*)
│   ├── DS Atender incidencia.puml/png
│   ├── DS Atender incidencia - Clasificar...puml/png
│   └── ...
├── use-case-diagrams/     # Use case diagrams (MCU_*)
│   └── Modelo de casos de uso SGI.puml/png
├── class-diagrams/        # Class diagrams (DC_*)
│   ├── DC Administrar inmuebles.puml/png
│   └── ...
├── deployment-diagrams/   # Deployment diagrams (DD_*)
├── package-diagrams/      # Package diagrams (DP_*)
└── sequence-diagrams-design/  # Design sequence diagrams (DS_*)
```

**Important note**: A single diagram can have multiple "views":
- General diagram: `DS Atender incidencia.puml`
- Specific views: `DS Atender incidencia - Clasificar incidencia.puml`

This allows both high-level visibility and specific detail views.

---

## Project Structure

```
rub-spect/
├── rup/                          # Workspace RUP (created by init)
│   ├── config.yaml
│   ├── flows/                    # flows by category
│   │   ├── analysis/            # Analysis phase flows
│   │   │   └── analysis.yaml
│   │   ├── design/              # Design phase flows
│   │   │   └── design.yaml
│   │   └── common/              # Common artifacts
│   │       └── common.yaml
│   ├── artifacts/               # Official artifacts
│   │   ├── vision.md
│   │   ├── glossary.md
│   │   └── supplementary.md
│   ├── templates/               # Templates
│   │   ├── proposal.md
│   │   ├── analysis.md
│   │   ├── design.md
│   │   ├── tasks.md
│   │   ├── use-case.md
│   │   ├── class-diagrams/
│   │   │   └── class-diagram.md
│   │   ├── state-diagrams/
│   │   │   └── state-diagram.md
│   │   ├── sequence-diagrams/
│   │   │   └── sequence-diagram.md
│   │   ├── sequence-diagrams-design/
│   │   │   └── sequence-diagram-design.md
│   │   ├── package-diagrams/
│   │   │   └── package-diagram.md
│   │   └── deployment-diagrams/
│   │       └── deployment-diagram.md
│   └── changes/                 # Changes
├── .opencode/skills/            # Agent skills (created by agent install)
├── openspec/                    # OpenSpec (optional)
├── AGENTS.md                    # Instructions
└── skills/                      # Document generation (existing)
```

---

## ponytail

Level: full

This project follows the Ponytail philosophy: simplest solution that works, no over-engineering.

1. Does this need to exist at all? (YAGNI)
2. Already in this codebase? (Reuse)
3. Stdlib does it? (Use it)
4. Native platform feature? (Prefer it)
5. Already-installed dependency? (Use it)
6. Can it be one line? (One line)
7. Only then: minimal code that works