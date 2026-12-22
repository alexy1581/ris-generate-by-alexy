# Guía de instalación para principiantes

## A. Para Alexy: actualizar el proyecto que ya funciona

1. Descarga y descomprime el ZIP en Windows (clic derecho → Extraer todo).
2. Abre la carpeta descomprimida. Debe verse index.html junto a assets, docs, tests, examples y worker.
3. Abre https://github.com/alexy1581/ris-generate-by-alexy. Verifica que estás en la rama main.
4. Para conservar un respaldo, pulsa Code → Download ZIP y guárdalo en una carpeta diferente.
5. En GitHub pulsa Add file → Upload files. Arrastra index.html, assets, docs, tests, examples y README.md. NO arrastres worker, ya configurado. Si GitHub muestra cambios en archivos existentes es normal.
6. Escribe «Etapa 3: generación RIS para Dialnet» en el mensaje de commit. Confirma directamente en main si tienes permiso.
7. En Settings → Pages conserva la configuración de la rama main, carpeta / (root). En Actions revisa que el despliegue de Pages concluya correctamente.
8. Abre https://alexy1581.github.io/ris-generate-by-alexy/ y pulsa Ctrl+F5. Busca Etapa 3 · v3.0.0.
9. Abre https://ris-generate-by-alexy-worker.alexy1581.workers.dev/ y confirma status: ready, mode: public_ojs y rateLimitReady: true. No lo modifiques si está listo.
10. Analiza una revista de los ejemplos de README. Revisa cada fila, selecciona los artículos y descarga el RIS.

Si Cloudflare inicia otro build al confirmar en GitHub, es por la conexión automática ya configurada. La etapa 3 cambia solo el frontend; el código y el archivo wrangler deben permanecer iguales en el repositorio.

## B. Instalación de cero (solo si no existe Worker)

Sube todos los archivos de este ZIP, incluida la carpeta worker, a la raíz de un repositorio de GitHub. Publica GitHub Pages desde main, / (root).

Para usar otra cuenta, cambia la URL de GitHub y la constante APP_ORIGIN en worker/index.js para que coincida con la procedencia de tu Página GitHub; cambia name en worker/wrangler.toml y workerUrl en assets/js/config.js por las direcciones de tu despliegue.

En el panel de Cloudflare, Workers & Pages, crea un Worker de código y conecta el repositorio. Configura la rama main, directorio raíz de compilación worker, comando de construcción vacío y comando de despliegue `npx wrangler@latest deploy`. Verifica que el nombre coincida con worker/wrangler.toml. El fichero incluye la configuración de rate limiter: RIS_RATE_LIMITER, ID 20261221, 120 solicitudes por 60 segundos y el flag global_fetch_strictly_public. No compartas el ID con un límite ajeno. Mantén el plan gratuito y supervisa el consumo.

Alternativa local: instala Node.js LTS, abre CMD en la carpeta worker y ejecuta `npx wrangler@latest login`, luego `npx wrangler@latest deploy`. Comprueba status ready y rateLimitReady true. Nunca publiques tokens en GitHub.

Documentación de Cloudflare:
- https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
- https://developers.cloudflare.com/workers/platform/limits/

## C. Si algo falla

- Versión antigua: espera el build de Pages y recarga Ctrl+F5.
- Fallo de conexión: verifica que el workerUrl es correcto y que el Worker devuelve el estado ready. No desactives la seguridad.
- Revista inaccesible: confirma una URL pública HTTPS de /issue/view/ID. Algunas instalaciones no admiten extracción automatizada.
- Sin descarga: consulta el detalle de validación; corrige errores, revisa avisos y marca las confirmaciones requeridas.
- Archivo en Descargas: los navegadores pueden preguntar dónde guardarlo. Ábrelo con Bloc de notas en UTF-8.
