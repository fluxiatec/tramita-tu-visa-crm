// Configuración del frontend.
// La contraseña del CRM se ingresa en el panel y se guarda solo en este navegador.
// No la escribas en este archivo: cualquiera que abra el sitio puede leer config.js.
window.CONFIG = {
  mode: "n8n",
  dataEndpoint: "/api/crm-data",
  n8n: {
    // Confirmar esta dirección contra la Production URL del nodo Webhook GET CRM en n8n.
    url: "https://fluxian8n-n8n.mpgtdy.easypanel.host/webhook/tramita-tu-visa-crm-lectura",
    auth: "bearer", // Authorization: Bearer
    token: "" // Vacío a propósito. La contraseña se guarda en el navegador, no en el repositorio.
  },
  timeoutMs: 30000,
  autoRefreshMs: 60000 // 0 desactiva la actualización automática
};
