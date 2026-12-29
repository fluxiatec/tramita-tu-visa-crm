# CRM de Tramitá tu Visa

Panel de **solo lectura**. Muestra clientes, grupos, alertas y anuncios a partir del Google Sheet, leído en vivo por el webhook GET de n8n. Los cambios de esta pantalla no se guardan en el Sheet.

El sitio está en [https://tramitatuvisa.fluxia.com.ar](https://tramitatuvisa.fluxia.com.ar).

## Qué hay en este repositorio

- `index.html`, `app.js` y `config.js`: interfaz y lógica del panel.
- `CNAME`: dominio personalizado de GitHub Pages, `tramitatuvisa.fluxia.com.ar`.

`config.js` queda en `mode: "n8n"`. La URL del webhook es `https://fluxian8n-n8n.mpgtdy.easypanel.host/webhook/tramita-tu-visa-crm-lectura`; confirmala contra la Production URL del nodo **Webhook GET CRM**. `n8n.token` queda vacío. La contraseña del CRM no se guarda en el repositorio.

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

Tiene que ser la **Production URL** del workflow activo (ruta `/webhook/...`).

En ese workflow:

1. Nodo **Webhook GET CRM** → **Allowed Origins (CORS)**: agregá `https://tramitatuvisa.fluxia.com.ar`.
2. Nodo **Verificar token** → `ORIGENES_PERMITIDOS`: el mismo origen, con `https` y sin barra final.
3. Guardá y dejá el workflow **activo**. n8n responde el preflight `OPTIONS`.

El origen del sitio y el permitido en n8n tienen que coincidir exactamente. Si el navegador bloquea la carga, el panel muestra **No se pudo conectar**.

## Contraseña del CRM

La contraseña que pide el panel es el valor de `CRM_READ_TOKEN` en EasyPanel. Se puede cambiar ahí. El panel la envía al webhook como `Authorization: Bearer` y el acceso también queda limitado por el **CORS** de `https://tramitatuvisa.fluxia.com.ar`.

1. Abrí el panel e ingresá la contraseña del CRM.
2. Si es correcta, el panel la guarda en el `localStorage` de **ese navegador**.
3. Al volver a abrir el sitio en el mismo dispositivo, no la vuelve a pedir.
4. Si el webhook responde **401**, el panel borra la contraseña guardada y muestra **Contraseña incorrecta**.
5. **Cerrar sesión** u **Olvidar contraseña en este dispositivo** la borra de ese navegador. La próxima visita vuelve a pedirla.

La contraseña no viaja en `config.js` ni en ningún archivo del repositorio. Quien use otro dispositivo, u otro navegador, tiene que ingresarla una vez ahí.

Si no hay conexión con el webhook, el panel muestra **No se pudo conectar** y no carga una copia de datos.

## Uso

Abrí [https://tramitatuvisa.fluxia.com.ar](https://tramitatuvisa.fluxia.com.ar), ingresá la contraseña del CRM y confirmá que el estado diga **En vivo**. Para salir, usá **Cerrar sesión**.
