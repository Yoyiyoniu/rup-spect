# Diagram Abbreviations (SGPM Standard)

## Nomenclatura

**REGLA IMPORTANTE**: Nunca use espacios en nombres de archivos o variables. Use `_` (guion bajo) en su lugar.

| Tipo de Diagrama | Abreviatura | Archivos de Ejemplo | Descripción |
|------------------|-------------|---------------------|-------------|
| Diagrama de Estados | DE | DE_Inmueble.puml, DE_Usuario.puml, DE_Contrato.puml | Diagramas para entidades del dominio |
| Diagrama de Secuencia | DS | DS_Atender_incidencia.puml, DS_Solicitar_cita.puml | Diagramas de secuencia de análisis |
| Diagrama de Secuencia (Diseño) | DDS | DS_Administrar_inmuebles.puml, DS_Mantener_contratos.puml | Diagramas de secuencia de diseño |
| Diagrama de Clases | DC | DC_Administrar_inmuebles.puml, DC_Solicitar_cita.puml | Diagramas de clases (dominio/diseño) |
| Diagrama de Casos de Uso | MCU | Modelo_de_casos_de_uso_SGI.puml | Diagrama de casos de uso general |
| Diagrama de Paquetes | DP | DP_Sistema_de_Gestion_de_Inmuebles.puml | Diagrama de paquetes del sistema |
| Diagrama de Despliegue | DD | DD_Sistema_de_Gestion_de_Inmuebles.puml | Diagrama de despliegue físico |

## Nomenclatura de Archivos

### Diagrama General (principal)
```
DS_Atender_incidencia.puml
DS_Atender_incidencia.png
```

### Diagramas Específicos (views detalladas)
```
DS_Atender_incidencia_-_Clasificar_incidencia.puml
DS_Atender_incidencia_-_Clasificar_incidencia.png

DS_Atender_incidencia_-_Registrar_evidencia_de_la_reparacion.puml
DS_Atender_incidencia_-_Registrar_evidencia_de_la_reparacion.png
```

## Conversiones de Espacios a Guiones Bajos

| Original | Con _ |
|----------|-------|
| Atender incidencia | Atender_incidencia |
| Registrar evidencia de la reparación | Registrar_evidencia_de_la_reparacion |
| Consultar catálogo de inmuebles | Consultar_catalogo_de_inmuebles |
| Sistema de Gestión de Inmuebles | Sistema_de_Gestion_de_Inmuebles |
| Modelo de casos de uso | Modelo_de_casos_de_uso |

## Estructura de Archivos

```
examples/diagrams/
├── state-diagrams/          # DE_*.puml
│   ├── DE_Inmueble.puml
│   ├── DE_Inmueble.png
│   ├── DE_Usuario.puml
│   ├── DE_Usuario.png
│   └── ...
├── sequence-diagrams/       # DS_*.puml (análisis)
│   ├── DS_Atender_incidencia.puml
│   ├── DS_Atender_incidencia_-_Clasificar_incidencia.puml
│   └── ...
├── sequence-diagrams-design/# DS_*.puml (diseño)
│   ├── DS_Administrar_inmuebles.puml
│   └── ...
├── class-diagrams/          # DC_*.puml
│   ├── DC_Administrar_inmuebles.puml
│   ├── DC_Modelo_clase_dominio.puml
│   └── ...
├── use-case-diagrams/       # MCU_*.puml
│   └── Modelo_de_casos_de_uso_SGI.puml
├── package-diagrams/        # DP_*.puml
│   └── DP_Sistema_de_Gestion_de_Inmuebles.puml
└── deployment-diagrams/     # DD_*.puml
    └── DD_Sistema_de_Gestion_de_Inmuebles.puml
```

## Reglas de Nombres

1. **Nunca espacios**: `DS Atender.puml` ❌ → `DS_Atender.puml` ✅
2. **Usar _ para múltiples palabras**: `Consultar_catalogo` ✅
3. **Usar - para views específicas**: `DS_Atender_-_Clasificar.puml` ✅
4. **Mantener mayúsculas iniciales de entidades**: `DE_Inmueble` ✅
5. **Minúsculas para tipos**: `state-diagrams/` ✅

## Plantillas RUPSpec

Cada tipo de diagrama tiene su propia plantilla en `rup/templates/`:

| Diagrama | Plantilla | Uso |
|----------|-----------|-----|
| DE | state-diagrams/state-diagram.md | Diagramas de estado |
| DS | sequence-diagrams/sequence-diagram.md | Diagramas de secuencia |
| DDS | sequence-diagrams-design/sequence-diagram-design.md | Diagramas de secuencia diseño |
| DC | class-diagrams/class-diagram.md | Diagramas de clases |
| DP | package-diagrams/package-diagram.md | Diagramas de paquetes |
| DD | deployment-diagrams/deployment-diagram.md | Diagramas de despliegue |

## Notas

- Todos los diagramas usan PlantUML (`.puml`)
- Se generan imágenes PNG automáticamente
- Diagramas generales + específicos = múltiples "views"
- Abreviaturas usadas en clases, archivos y commits
- **NUNCA usar espacios en nombres de archivos**