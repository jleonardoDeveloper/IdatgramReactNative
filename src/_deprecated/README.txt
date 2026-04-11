ARCHIVOS EN DESUSO — NO BORRAR SIN LEER ESTO
=============================================

Archivos en esta carpeta:
  - client.ts      (originalmente en src/api/client.ts)
  - api.ts         (originalmente en src/services/api.ts)

¿Qué hacían?
------------
Estos archivos formaban una capa de comunicación HTTP con un servidor REST personalizado que se esperaba estuviera corriendo en:
    https://api.idatgram.com

- client.ts:  Configuraba un cliente con interceptores para adjuntar
              tokens JWT en cada request y hacer logout automático en errores 401.

- api.ts:     Definía servicios tipados sobre ese cliente — authService,
              postsService, usersService, commentsService, notificationsService,
              storiesService — con métodos como login(), likePost(), followUser(), etc.

¿Por qué ya no se usan?
El backend de la aplicación fue implementado con Supabase, que reemplaza
completamente la necesidad de un servidor REST propio. Supabase provee:

  - Base de datos PostgreSQL en la nube
  - Autenticación con JWT (sesiones, refresh, logout)
  - Almacenamiento de archivos (imágenes de posts, avatars, historias)
  - API REST y realtime generada automáticamente

La app ahora sigue este flujo:

    Pantalla / Store  →  Supabase SDK (src/lib/supabase.ts)  →  Supabase Cloud

En ningún momento se llama a client.ts ni a api.ts desde ninguna pantalla,
store ni utilidad del proyecto. Son código muerto desde que se adoptó Supabase.

¿Se pueden borrar definitivamente?
-----------------------------------
Sí. Se conservan aquí únicamente como referencia histórica para la evaluación.
