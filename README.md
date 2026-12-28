# CRM v2 de Tramitá tu Visa

Panel interno de **solo lectura**. Muestra clientes, grupos, alertas y anuncios a partir del Google Sheet, leído en vivo por el webhook GET de n8n. Los cambios de esta pantalla no se guardan en el Sheet.

El sitio de producción es [https://tramitatuvisa.fluxia.com.ar](https://tramitatuvisa.fluxia.com.ar).

## Qué hay en este repositorio

- `index.html`, `app.js` y `config.js`: interfaz y lógica del panel.
- `CNAME`: dominio personalizado de GitHub Pages, `tramitatuvisa.fluxia.com.ar`.

`config.js` queda en `mode: "n8n"`. La URL del webhook es `https://fluxian8n-n8n.mpgtdy.easypanel.host/webhook/tramita-tu-visa-crm-lectura`; confirmala contra la Production URL del nodo **Webhook GET CRM** antes de dar el sitio por conectado. `n8n.token` queda vacío: el token se escribe en el panel, vive solo en memoria y se borra al cerrar sesión. No lo commitees.

No subas copias del Sheet, capturas, scripts locales ni secretos. `.gitignore` excluye `datos_sheet_cache.json`, `*.png`, `.env*`, `resultado_pruebas.json` y archivos temporales locales.

## Desplegar con GitHub Pages

En el repositorio `fluxiatec/tramita-tu-visa-crm`:

1. **Settings → Pages**.
2. **Source**: **Deploy from a branch**.
3. Rama `main` y carpeta **`/ (root)`**. Guardá.
4. **Custom domain**: `tramitatuvisa.fluxia.com.ar`. El archivo `CNAME` de la raíz ya tiene ese valor.
5. Activá **Enforce HTTPS** cuando el dominio quede verificado.

Cada push a `main` vuelve a publicar el sitio.

GitHub Pages en el plan gratuito publica repositorios **públicos**. Para publicarlo desde un repositorio **privado** hace falta **GitHub Pro** (o un plan que incluya GitHub Pages en repos privados).

## Dominio `tramitatuvisa.fluxia.com.ar`

En el DNS de `fluxia.com.ar`, creá un **CNAME**:

- Host / nombre: `tramitatuvisa`
- Destino: `fluxiatec.github.io`

Sin `https://` y sin barra final. Cuando ese registro resuelva, GitHub emite el certificado y se puede dejar **Enforce HTTPS** activo.

## CORS del webhook GET en n8n

El panel hace `GET` a:

`https://fluxian8n-n8n.mpgtdy.easypanel.host/webhook/tramita-tu-visa-crm-lectura`

Tiene que ser la **Production URL** del workflow activo (ruta `/webhook/...`), no la Test URL (`/webhook-test/...`).

En ese workflow:

1. Nodo **Webhook GET CRM** → **Allowed Origins (CORS)**: agregá `https://tramitatuvisa.fluxia.com.ar`.
2. Nodo **Verificar token** → `ORIGENES_PERMITIDOS`: el mismo origen, con `https` y sin barra final.
3. Guardá y dejá el workflow **activo**. n8n responde solo el preflight `OPTIONS`.

El origen del sitio y el permitido en n8n tienen que coincidir exactamente. Si el navegador bloquea la carga, el panel lo informa como un posible CORS.

## Protección de los datos

Los datos del Sheet los protege el **token de solo lectura** del webhook de n8n, más el **CORS** restringido a `https://tramitatuvisa.fluxia.com.ar`. El token no está en el repositorio: se ingresa en el panel en cada sesión. Sin ese token, el webhook no entrega la planilla.

La pantalla de ingreso muestra la contraseña de demo local `demo-visa`. Esa demo no sustituye el token del webhook.

## Uso

Abrí el sitio, entrá con la demo local si aparece la pantalla de acceso y, en **Token de lectura de n8n**, pegá el token de lectura. El panel tiene que quedar en **En vivo vía n8n**.
