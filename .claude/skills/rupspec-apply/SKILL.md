---
name: rupspec-apply
description: Implementa un cambio RUPSpec aprobado y registra sus tareas.
argument-hint: [id-del-cambio]
disable-model-invocation: true
rupspec-version: 0.1.0
---

# RUPSpec apply

Cambio: $ARGUMENTS

Exige una petición explícita del usuario y aprobación con rupspec apply <id> --approved. Consulta rupspec status <id> --json antes de trabajar. Realiza las tareas aprobadas, registra cada una con rupspec task <id> <task-id> --done y valida al final. No alteres vigentes directamente.

Usa la salida --json de la CLI como fuente de estado, dependencias y hallazgos. La presencia de tasks.md no basta para considerar un cambio listo.
