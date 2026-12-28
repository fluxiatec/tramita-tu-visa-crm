# CRM v2 de Tramitá tu Visa

Panel interno de **solo lectura**. Muestra clientes, grupos, alertas y anuncios a partir del Google Sheet, leído en vivo por el webhook GET de n8n. Los cambios de esta pantalla no se guardan en el Sheet.

El sitio de producción es [https://tramitatuvisa.fluxia.com.ar](https://tramitatuvisa.fluxia.com.ar).

## Qué hay en este repositorio

- `index.html`, `app.js` y `config.js`: interfaz y lógica del panel.
- `netlify.toml`: sitio estático (`publish = "."`) y encabezados para que los buscadores no indexen el CRM (`X-Robots-Tag: noindex, nofollow`, más `X-Frame-Options`, `X-Content-Type-Options` y `Referrer-Policy`).

`config.js` queda en `mode: "n8n"`. La URL del webhook es la Production URL prevista de n8n; confirmala contra la Production URL del nodo **Webhook GET CRM** antes de dar el sitio por conectado. `n8n.token` queda vacío: el token se escribe en el panel, vive solo en memoria y se borra al cerrar sesión. No lo commitees.

No subas copias del Sheet, capturas, scripts locales ni secretos. `.gitignore` excluye `datos_sheet_cache.json`, `*.png`, `.env*`, `resultado_pruebas.json` y archivos temporales locales.

## Desplegar en Netlify desde GitHub

1. En Netlify: **Add new project** → **Import an existing project** → GitHub → `fluxiatec/tramita-tu-visa-crm`.
2. La build sale de `netlify.toml`: directorio de publicación `.`, sin comando de build. Rama de producción: `main`.
3. Publicá el sitio. Cada push a `main` vuelve a desplegarlo.

## Dominio `tramitatuvisa.fluxia.com.ar`

1. En el proyecto de Netlify: **Domain management** → **Add a domain** → `tramitatuvisa.fluxia.com.ar`.
2. Netlify muestra el registro en **Pending DNS verification**. Usá ese destino, no uno inventado.
3. En el DNS de `fluxia.com.ar`, creá un **CNAME**:
   - Host / nombre: `tramitatuvisa`
   - Destino: el subdominio `*.netlify.app` del proyecto (el valor que indica Netlify). Sin `https://` y sin barra final.
4. Cuando el CNAME resuelva, Netlify emite el certificado HTTPS. La propagación puede tardar.

Referencia: [Configure external DNS for a custom domain](https://docs.netlify.com/manage/domains/configure-domains/configure-external-dns/).

## CORS del webhook GET en n8n

El panel hace `GET` a:

`https://n8ncarlitos.fluxia.com.ar/webhook/tramita-tu-visa-crm-lectura`

Tiene que ser la **Production URL** del workflow activo (ruta `/webhook/...`), no la Test URL (`/webhook-test/...`).

En ese workflow:

1. Nodo **Webhook GET CRM** → **Allowed Origins (CORS)**: agregá `https://tramitatuvisa.fluxia.com.ar`.
2. Nodo **Verificar token** → `ORIGENES_PERMITIDOS`: el mismo origen, con `https` y sin barra final.
3. Guardá y dejá el workflow **activo**. n8n responde solo el preflight `OPTIONS`.

El origen del sitio y el permitido en n8n tienen que coincidir exactamente. Si el navegador bloquea la carga, el panel lo informa como un posible CORS.

## Antes de compartir el link con el cliente

Activá la protección de acceso del sitio en el dashboard de Netlify **antes** de pasar el link. La contraseña `demo-visa` que muestra la pantalla de ingreso es una demo local del prototipo: no es seguridad de producción y no reemplaza esa protección.

Estos ajustes no se configuran en este repositorio:

- Planes con **Project visibility**: Project configuration → General → Visitor access → [Project visibility](https://app.netlify.com/projects/SITE_NAME/configuration/general/#project-visibility). La contraseña compartida (**Password**) está en Pro. En Free o Personal, usá **Private**.
- Planes con **Password Protection**: Project configuration → General → Visitor access → [Password Protection](https://app.netlify.com/projects/SITE_NAME/configuration/general#visitor-access) → contraseña básica, alcance de todos los deploys.

La visibilidad del proyecto la cambian Team Owners y Developers con acceso al proyecto. La Password Protection la cambia un Developer en el sitio. Hace falta al menos un deploy de producción exitoso antes de pasar un proyecto privado a público.

## Uso

Abrí el sitio, entrá con la demo local si aparece la pantalla de acceso y, en **Token de lectura de n8n**, pegá el token de lectura. El panel tiene que quedar en **En vivo vía n8n**.
