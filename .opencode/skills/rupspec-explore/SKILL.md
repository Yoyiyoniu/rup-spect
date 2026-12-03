---
name: rupspec-explore
description: Flujo explore de RUPSpec
rupspec-version: 0.1.0
---

# RUPSpec explore

Lee los artefactos y fuentes sin editar. Consulta rupspec list --json y rupspec status <id> --json cuando exista un cambio. Si una ambigüedad cambia alcance o criterios, pregunta y registra la respuesta; no inventes contenido.

Usa la salida --json de la CLI como fuente de estado, dependencias y hallazgos. La presencia de tasks.md no basta para considerar un cambio listo.
