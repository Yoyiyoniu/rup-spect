---  
id: [PENDIENTE: id-kebab-case]  
type: class-diagram  
title: [PENDIENTE: título del diagrama]  
status: draft  
---  

# [Nombre del diagrama]

## clases

### [ClassName]
- **Atributos**:
  - [attribute1]: [Type]
  - [attribute2]: [Type]
- **Métodos**:
  - [method1]([params]): [ReturnType]
  - [method2]([params]): [ReturnType]

## relaciones

- [ClassA] -- [ClassB]: [association/type]
- [ClassC] *-- [ClassD]: [composition]
- [ClassE] o-- [ClassF]: [aggregation]
- [ClassG] --|> [ClassH]: [inheritance]

## Diagrama

```plantuml
@startuml
class ClassA {
  -attribute1: Type
  +method1(): ReturnType
}
class ClassB {
  -attribute2: Type
}

ClassA -- ClassB : association
@enduml
```

## Notas

[PENDIENTE: agregar notas relevantes. Responsable: usuario.]