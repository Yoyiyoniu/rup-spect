---  
id: [PENDIENTE: id-kebab-case]  
type: deployment-diagram  
title: [PENDIENTE: título del diagrama]  
status: draft  
---  

# [Nombre del diagrama]

## nodos

- [node-server]: [Descripción del servidor/nodo]
- [node-client]: [Descripción del cliente]
- [node-database]: [Descripción de la base de datos]

## Componentes

- [component-web]: [Componente web/frontend]
- [component-api]: [Componente API/backend]
- [component-database]: [Componente base de datos]

## Conexiones

- [node-server] -- [node-client]: [Protocolo/Conexión]
- [node-server] -- [node-database]: [Protocolo/Conexión]

## Diagrama

```plantuml
@startuml
node "node-server" {
  component "component-web"
  component "component-api"
}
node "node-client" {
  component "component-client"
}
node "node-database" {
  component "component-database"
}

node-server -- node-client : HTTP/HTTPS
node-server -- node-database : JDBC/ODBC
@enduml
```

## Notas

[PENDIENTE: agregar notas relevantes. Responsable: usuario.]