// Configuración del frontend.
// Preferí ingresar el token desde el panel: queda solo en memoria hasta cerrar sesión.
// Todo lo que se guarde en este archivo puede leerlo cualquier persona que abra el panel.
// No guardes tokens reales acá si vas a compartir o publicar estos archivos.
window.CONFIG = {
  mode: "n8n", // "n8n": conexión directa al webhook GET de n8n | "snapshot": servidor local
  dataEndpoint: "/api/crm-data",
  snapshotEndpoint: "/api/crm-snapshot",
  n8n: {
    // Confirmar esta dirección contra la Production URL del nodo Webhook GET CRM en n8n.
    // Tiene que ser la URL de producción (ruta /webhook/...), no la Test URL (/webhook-test/...).
    url: "https://fluxian8n-n8n.mpgtdy.easypanel.host/webhook/tramita-tu-visa-crm-lectura",
    auth: "bearer", // "bearer": Authorization: Bearer | "x-crm-token": X-CRM-Token | "query": ?token= (menos seguro)
    token: "" // Vacío a propósito. Se ingresa en memoria desde el panel y se borra al cerrar sesión.
  },
  timeoutMs: 30000,
  autoRefreshMs: 60000 // 0 desactiva la actualización automática
};
