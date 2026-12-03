---  
id: [PENDIENTE: id-kebab-case]  
type: sequence-diagram  
title: [PENDIENTE: título del diagrama]  
status: draft  
---  

# [Nombre del diagrama]

## Participantes

- [Actor/Actante]: [Descripción]
- [Clase1]: [Descripción]
- [Clase2]: [Descripción]

## Secuencia

1. [Actor] -> [Clase1]: [Mensaje]
2. [Clase1] -> [Clase2]: [Mensaje]
3. [Clase2] --> [Clase1]: [Respuesta]
4. [Clase1] --> [Actor]: [Respuesta final]

## Precondiciones

- [Condición 1]
- [Condición 2]

## Postcondiciones

- [Resultado 1]
- [Resultado 2]

## Diagrama

```plantuml
@startuml
actor Actor as actor
actor "Clase1" as c1
actor "Clase2" as c2

actor -> c1 : Mensaje
c1 -> c2 : Mensaje
c2 --> c1 : Respuesta
c1 --> actor : Respuesta
@enduml
```

## Notas

[PENDIENTE: agregar notas relevantes. Responsable: usuario.]