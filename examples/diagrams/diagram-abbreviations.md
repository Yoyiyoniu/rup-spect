# Diagram Abbreviations (SGPM Standard)

## Tabla de abreviaturas

| Tipo de Diagrama | Abreviatura | Archivos de Ejemplo | Descripción |
|------------------|-------------|---------------------|-------------|
| Diagrama de Estados | DE | DE Inmueble.puml, DE Usuario.puml, DE Contrato.puml | Diagramas para entidades del dominio |
| Diagrama de Secuencia | DS | DS Atender incidencia.puml, DS Solicitar cita.puml | Diagramas de secuencia de análisis |
| Diagrama de Secuencia (Diseño) | DDS | DS Administrar inmuebles.puml, DS Mantener contratos.puml | Diagramas de secuencia de diseño |
| Diagrama de Clases | DC | DC Administrar inmuebles.puml, DC Solicitar cita.puml | Diagramas de clases (dominio/diseño) |
| Diagrama de Casos de Uso | MCU | Modelo de casos de uso SGI.puml | Diagrama de casos de uso general |
| Diagrama de Paquetes | DP | DP Sistema de Gestión de Inmuebles.puml | Diagrama de paquetes del sistema |
| Diagrama de Despliegue | DD | DD Sistema de Gestión de Inmuebles.puml | Diagrama de despliegue físico |

## Nomenclatura de Archivos

### Diagrama General (principal)
```
DS Atender incidencia.puml
DS Atender incidencia.png
```

### Diagramas Específicos (views detalladas)
```
DS Atender incidencia - Clasificar incidencia.puml
DS Atender incidencia - Clasificar incidencia.png

DS Atender incidencia - Registrar evidencia de la reparación.puml
DS Atender incidencia - Registrar evidencia de la reparación.png
```

## Estructura de Archivos

```
examples/diagrams/
├── state-diagrams/          # DE_*.puml
│   ├── DE Inmueble.puml
│   ├── DE Inmueble.png
│   ├── DE Usuario.puml
│   ├── DE Usuario.png
│   ├── DE Contrato.puml
│   ├── DE Contrato.png
│   ├── DE Cita.puml
│   ├── DE Cita.png
│   ├── DE Cobro.puml
│   ├── DE Cobro.png
│   ├── DE Incidencia.puml
│   ├── DE Incidencia.png
│   └── DE Reparacion.puml
│       └── DE Reparacion.png
├── sequence-diagrams/       # DS_*.puml (análisis)
│   ├── DS Atender incidencia.puml
│   ├── DS Atender incidencia - Clasificar incidencia.puml
│   ├── DS Atender incidencia - Registrar evidencia.puml
│   ├── DS Solicitar cita.puml
│   ├── DS Solicitar cita - Registrar solicitud.puml
│   └── DS Solicitar cita - Cancelar cita.puml
├── sequence-diagrams-design/# DS_*.puml (diseño)
│   ├── DS Administrar inmuebles.puml
│   ├── DS Administrar inmuebles - Registrar inmueble.puml
│   ├── DS Administrar inmuebles - Consultar inmueble.puml
│   ├── DS Mantener contratos.puml
│   ├── DS Mantener usuarios.puml
│   └── DS Realizar pago de renta.puml
├── class-diagrams/          # DC_*.puml
│   ├── DC Administrar inmuebles.puml
│   ├── DC Atender incidencia.puml
│   ├── DC Solicitar cita.puml
│   ├── DC Mantener contratos.puml
│   ├── DC Mantener usuarios.puml
│   └── Modelo clase dominio.puml
├── use-case-diagrams/       # MCU_*.puml
│   └── Modelo de casos de uso SGI.puml
├── package-diagrams/        # DP_*.puml
│   └── DP Sistema de Gestión de Inmuebles.puml
└── deployment-diagrams/     # DD_*.puml
    └── DD Sistema de Gestión de Inmuebles.puml
```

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
