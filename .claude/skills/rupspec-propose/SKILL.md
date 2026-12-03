---
name: rupspec-propose
description: Planea un cambio RUPSpec (sólo propuesta, sin implementar). Úsala cuando el usuario pida proponer o planear un cambio RUP.
argument-hint: [id-del-cambio]
rupspec-version: 0.1.0
---

# RUPSpec propose

Cambio: $ARGUMENTS

Produce solamente planeación. Usa rupspec instructions <artifact> --change <id> --json y rupspec status <id> --json. No implementes ni modifiques artefactos vigentes. Detente al completar la propuesta y espera una nueva petición para aplicar. Ante una ambigüedad material, pregunta antes de decidir.

Usa la salida --json de la CLI como fuente de estado, dependencias y hallazgos. La presencia de tasks.md no basta para considerar un cambio listo.
