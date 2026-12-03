---
name: rupspec-archive
description: Archiva un cambio RUPSpec completo y validado.
rupspec-version: 0.1.0
---

# RUPSpec archive

Consulta rupspec status <id> --json y ejecuta rupspec validate <id> --strict --json. Exige tareas completas y ausencia de bloqueos antes de rupspec archive <id>. Si hay ambigüedad o errores, detente y pide orientación.

Usa la salida --json de la CLI como fuente de estado, dependencias y hallazgos. La presencia de tasks.md no basta para considerar un cambio listo.
