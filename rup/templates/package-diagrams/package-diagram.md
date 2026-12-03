---  
id: [PENDIENTE: id-kebab-case]  
type: package-diagram  
title: [PENDIENTE: título del diagrama]  
status: draft  
---  

# [Nombre del diagrama]

## Paquetes

- [package-name]: [Descripción del paquete]
- [package-another]: [Descripción]

## Dependencias

- [package-a] --> [package-b]: [tipo de dependencia]
- [package-b] --> [package-c]: [tipo de dependencia]

## Diagrama

```plantuml
@startuml
package "package-name" {
  class Class1
  class Class2
}
package "package-another" {
  class Class3
  class Class4
}

package-name --> package-another : depends
@enduml
```

## Notas

[PENDIENTE: agregar notas relevantes. Responsable: usuario.]