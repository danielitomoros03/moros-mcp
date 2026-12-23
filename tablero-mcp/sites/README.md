# Tablero Kanban en otra cuenta de ChatGPT

Un plugin alojado en Sites pertenece a la cuenta que lo publica. [OpenAI explica los límites de uso compartido](https://help.openai.com/en/articles/20001547-hosting-a-plugin-with-chatgpt-sites). Para una segunda cuenta personal con acceso a Sites, publica otra instancia privada. Cada instalación mantiene su propia sesión. Puedes usar la misma cuenta de Google para ver los mismos tableros.

### Solicitud para Codex en la segunda cuenta

> Usa la herramienta Sites en esta cuenta para desplegar una copia privada de Tablero Kanban desde https://github.com/danielitomoros03/moros-mcp, carpeta tablero-mcp/sites. Sigue su README, usa un Worker ESM y crea el plugin MCP. Genera una clave de sesión nueva y muéstrame la URL del sitio cuando se publique.

### Publicación por la cuenta propietaria

1. Descarga el repositorio completo. Desde tablero-mcp/sites ejecuta `node scripts/prepare.mjs`. Esto copia los esquemas y operaciones desde ../src y prepara la capacidad mcp con almacenamiento R2. Copia esta carpeta preparada a un directorio independiente para Sites, sin el Git del repositorio padre. La carpeta de destino debe ser un proyecto nuevo. El manifiesto .openai/hosting.json se debe incluir en el repositorio propio de Sites con el identificador del nuevo proyecto.
2. Crea un sitio privado nuevo en la cuenta de destino con el flujo de Sites para Worker ESM. Guarda el project_id que devuelve Sites en .openai/hosting.json y conserva r2 igual a BUCKET y capabilities igual a ["mcp"]. Genera 32 bytes aleatorios con un generador criptográfico y configura su representación base64 como secreto SESSION_KEY mediante Sites. Nunca muestres el valor ni lo incluyas en los archivos.
3. Instala las dependencias del lockfile. Ejecuta `npm run build`, `npm run validate` y `node scripts/check.mjs`. Las pruebas simulan Firebase. Publica el Worker como privado en Sites. Verifica el estado de la publicación y la conexión del plugin Tablero Kanban.
4. El administrador de Firebase debe añadir el dominio exacto de la nueva URL a Authentication → Settings → Authorized domains del proyecto de Tablero. Comparte solo la URL con el administrador. Evita comodines y dominios ajenos. Para otra instancia de Firebase, cambia antes los identificadores web en worker/config.ts.
5. Abre el sitio, pulsa **Continuar con Google** y vincula tu cuenta de Tablero. Selecciona el plugin en un chat nuevo y pide «Lista mis tableros». Si no aparece, revisa Plugins → Personal en la misma cuenta y espacio.

El sitio guarda la sesión cifrada por usuario. Para revocar el acceso, pulsa **Desconectar Tablero** y desconecta el plugin en ChatGPT. Al retirar una instalación elimina su dominio de Firebase Auth.
