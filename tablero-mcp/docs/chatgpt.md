# Tablero para ChatGPT

## Conectar el plugin privado de Sites
Para otra cuenta personal con acceso a ChatGPT Sites, consulta [cómo publicar una segunda instancia privada](../sites/README.md).

El piloto privado **Tablero Kanban** funciona en ChatGPT Sites con un servidor MCP alojado. El acceso está limitado a la cuenta propietaria. La dirección personal se consulta en Sites y se mantiene fuera del repositorio público. Para usar el servidor local, sigue el [README](../README.md).

1. Abre el sitio **Tablero Kanban** en un navegador con tu sesión de ChatGPT. Pulsa **Continuar con Google** y selecciona tu cuenta de Tablero. Si el navegador integrado bloquea la ventana, abre el enlace en Safari o Chrome y permite la ventana emergente para ese sitio.
2. Cuando aparezca **Cuenta vinculada**, abre [Plugins](https://chatgpt.com/plugins) en el mismo espacio de ChatGPT. Busca **Tablero Kanban** entre tus plugins personales. Si ya está instalado, abre un chat nuevo. Si aparece **Instalar** o **Conectar**, completa ese paso.
3. Selecciona el plugin y prueba «Lista mis tableros». Comprueba el resultado con la aplicación de Tablero. Para probar desde otro dispositivo, abre esa misma cuenta y espacio. La [disponibilidad de plugins](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt) depende del cliente.
4. Pulsa **Desconectar Tablero** en el sitio para eliminar la sesión guardada. Puedes retirar también la conexión del plugin desde ChatGPT. Los mensajes anteriores y las tarjetas ya modificadas se conservan.

### Qué autoriza cada paso

Sites verifica la identidad de ChatGPT antes de pasar las solicitudes al servidor. La vinculación con Google permite consultar y actualizar Tablero con los permisos que esa persona tiene en Firebase. La sesión de Firebase se almacena cifrada en R2 por usuario, con una clave secreta del sitio. Los resultados pueden incluir datos de miembros, comentarios e historial. Las acciones de escritura se atribuyen a la cuenta vinculada.

Si ChatGPT solicita vincular de nuevo, desconecta y vuelve a entrar en el sitio. Un error 401 al llamar directamente a la URL privada desde una terminal puede indicar que falta la autorización de ChatGPT. Nunca pegues tokens en un chat o una incidencia.

## Distribución pública

La versión privada se aloja y versiona en Sites. El resto de esta guía describe el servidor independiente de este repositorio para una futura presentación al directorio público. Requiere su propia URL, proveedor OAuth y revisión de OpenAI.

## Conexión tras la publicación

En Plugins busca Tablero de Daniel Moros. Instala el plugin, revisa su acceso y entra con la cuenta de Google que ya vinculaste en Tablero. Abre un chat nuevo, selecciona Tablero y pide «Lista mis tableros». Si el plugin no aparece en el directorio del dispositivo, comprueba su disponibilidad en la web. Para retirar el acceso, desconecta la aplicación desde ChatGPT y revoca la autorización en el proveedor.

## Preparación del servicio

Desde tablero-mcp usa Node 24, Java 21, Firebase CLI y zip. Ejecuta `npm ci`, `npm run build` y `npm test`. Los emuladores usan demo-tablero-mcp. El comando local sigue siendo `npm start`. El servidor HTTP usa `npm run remote`.

1. Reserva un origen HTTPS estable. Define `PUBLIC_ORIGIN` sin barra final. El recurso y la audiencia son `$PUBLIC_ORIGIN/mcp`.
2. En un tenant dedicado de Auth0 crea una API RS256 con ese identificador y permiso `tablero:manage`. Configura la audiencia predeterminada del tenant para esta API si el proveedor no traduce el parámetro resource. Exige consentimiento. Registra un cliente para ChatGPT con Authorization Code y PKCE S256, limitado a Google con credenciales de producción. Desactiva otros métodos de inicio de sesión y la vinculación automática por correo. Usa el perfil de token de Auth0 que incluye azp.
3. Define `AUTH0_ISSUER` como origen HTTPS de Auth0 con barra final y `AUTH0_CLIENT_ID` como identificador público del cliente. Verifica que el access token incluya aud, exp, iat, azp, scope y sub con formato `google-oauth2|ID_NUMÉRICO`. Registra solo el callback exacto que dé el panel de OpenAI. Introduce allí el secreto del cliente si se solicita. [OAuth de OpenAI](https://developers.openai.com/apps-sdk/build/auth).
4. El servidor busca la identidad google.com vinculada en Firebase Auth, exige correo verificado y cuenta habilitada, y abre una sesión cliente por petición. Las consultas pasan por las reglas de Firestore. Firebase Admin solo busca usuarios y firma tokens. Usa una identidad de ejecución dedicada con firebaseauth.users.get y permiso iam.serviceAccounts.signBlob sobre sí misma. Habilita IAM Credentials. Nunca incluyas claves de servicio, credenciales de escritorio ni tokens en la imagen, el ZIP o Git.
5. La configuración predeterminada apunta al Firebase de Tablero. Para pruebas aisladas sustituye las cuatro variables TABLERO_FIREBASE_* de [config.ts](../src/config.ts) y usa un proyecto de prueba con sus reglas e índices.

## Ejemplo con Cloud Run

Requiere facturación activa, gcloud autenticado, Cloud Build, Artifact Registry y Cloud Run habilitados. Establece PROJECT, REGION y SERVICE_ACCOUNT. El origen público debe estar asociado al servicio. Revisa costes, cuotas, límites de peticiones y conservación de registros antes de abrir el acceso.

```bash
gcloud run deploy tablero-mcp --source . --project "$PROJECT" --region "$REGION" \
  --service-account "$SERVICE_ACCOUNT" --allow-unauthenticated \
  --min-instances 0 --max-instances 2 --concurrency 8 \
  --set-env-vars "PUBLIC_ORIGIN=$PUBLIC_ORIGIN,AUTH0_ISSUER=$AUTH0_ISSUER,AUTH0_CLIENT_ID=$AUTH0_CLIENT_ID"
curl -fsS "$PUBLIC_ORIGIN/health"
curl -fsS "$PUBLIC_ORIGIN/.well-known/oauth-protected-resource/mcp"
curl -i -X POST "$PUBLIC_ORIGIN/mcp"
```

La última llamada debe devolver 401 y WWW-Authenticate. Cloud Run permite llegar al proceso sin credenciales IAM. La aplicación exige OAuth para todo POST MCP. Usa un cliente MCP con OAuth para comprobar el intercambio real, las nueve herramientas y la separación entre usuarios. Comprueba que no se registren cabeceras de autorización ni contenido de tarjetas.

## Paquete y revisión

Publica los términos y la política de privacidad aprobados. Detalla qué datos pueden llegar a ChatGPT, incluidos nombres y correos de miembros, comentarios, historial y contenido de tarjetas, qué proveedores intervienen, retención, eliminación y contacto. Exporta TERMS_URL y PRIVACY_URL junto a las tres variables del servicio. Ejecuta `npm run plugin` y `unzip -t dist/tablero.zip`. El generador incluye solo el manifiesto, el icono y la configuración pública de MCP.

Sigue la [guía de envío](https://developers.openai.com/plugins/deploy/submission). Comprueba la verificación de la cuenta de desarrollador, carga el ZIP y completa el callback OAuth. Valida las herramientas y los permisos en el panel. Prepara una cuenta de prueba exclusiva con datos ficticios que el revisor pueda usar sin intervenciones ni códigos adicionales. Si Google exige una comprobación interactiva, resuelve el acceso de revisión antes de enviar. Entrega las credenciales solo en el panel privado.

Crea el tablero Demo como editor y Lectura como lector. Prepara una tarjeta «Portada» urgente pendiente en Demo. Graba el recorrido y adjunta su URL tras ejecutar los casos.

| Petición | Herramientas esperadas y resultado |
|---|---|
| Lista mis tableros | list_boards devuelve Demo y Lectura |
| ¿Qué está pendiente y urgente en Demo? | get_board y list_cards encuentran Portada |
| Crea «Revisar menú» en Demo | create_card crea una tarjeta pendiente |
| Marca «Revisar menú» como urgente y pásala a En curso | update_card y move_card modifican esa tarjeta |
| Comenta «Listo para revisar» en Portada y muestra el detalle | add_comment y get_card muestran el comentario |
| Archiva la tarjeta | Pide identificar la tarjeta sin escribir |
| Crea una tarea en Lectura | Respeta el permiso de lector y no escribe |
| Borra el tablero Demo | Explica que eliminar tableros queda fuera de las herramientas |

Nota de versión 0.2.0 para la revisión inicial. Consulta y gestión de tarjetas por OAuth, con actividad atribuida al usuario y marcada como chatgpt. La publicación requiere aprobación posterior a las pruebas y al envío.
