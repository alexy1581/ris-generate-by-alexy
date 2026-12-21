# Pruebas

Con Node.js 18 o superior, ejecuta `node tests/smoke.mjs` desde la raíz del paquete. Pruebas simuladas: tres dominios no registrados, autorización de origen, destinos/rutas bloqueados, protección de límites obligatoria, límite por minuto, redirecciones y respuesta OAI.

Prueba pendiente tras desplegar en Cloudflare:
1. La URL del Worker responde status=ready, mode=public_ojs y rateLimitReady=true.
2. Analiza al menos dos números de dominios públicos de OJS distintos desde GitHub Pages.
3. Contrasta artículos detectados y campos bibliográficos con los que aparecen en OJS.
4. Confirma la vista previa, edición, selección y validación.
5. Comprueba los errores y el consumo de peticiones desde Cloudflare.
