# Instalación — etapa 3.3.3

## Actualizar el proyecto ya creado

1. Descarga una copia del repositorio en https://github.com/alexy1581/ris-generate-by-alexy (Code → Download ZIP).
2. Descarga y extrae el ZIP 3.3.3 en Windows. Entra en la carpeta hasta que veas index.html, assets y worker.
3. Abre el repositorio, rama main, pulsa Add file → Upload files. Arrastra index.html, assets, docs, tests, examples, worker y README.md. Conserva .nojekyll y LICENSE. No subas el ZIP ni una carpeta envolvente.
4. Commit changes: «Etapa 3.3.3: nueva identidad RESUME GENERATE By Jabes». Confirma en main.
5. En GitHub: Settings → Pages, conserva main y /(root). Actions muestra la publicación.
6. En Cloudflare: Workers & Pages → ris-generate-by-alexy-worker → Settings → Builds, conserva repositorio alexy1581/ris-generate-by-alexy, rama main, Root directory worker, Build command vacío, Deploy command npx wrangler@latest deploy. No deshabilites builds. Verifica el despliegue en Deployments.
7. Espera la publicación de GitHub Pages. Endpoint https://ris-generate-by-alexy-worker.alexy1581.workers.dev/ debe indicar service RESUME GENERATE By Jabes, version 3.2.0, status ready, mode public_ojs, rateLimitReady true.
8. Abre https://alexy1581.github.io/ris-generate-by-alexy/ y pulsa Ctrl+F5; verifica Etapa 3 · v3.3.3.

**Importante:** esta actualización mantiene el repositorio, GitHub Pages y la URL del Worker actuales. El Worker 3.2.0 solo cambia el nombre del servicio que muestra su respuesta de estado; se actualiza automáticamente al subir la carpeta worker al repositorio conectado. No hace falta modificar la configuración de Cloudflare. Conserva las protecciones.

## Instalación de cero (otra cuenta)

Sube todos los ficheros y conserva LICENSE. Habilita GitHub Pages (main, root). Nombre del Worker en worker/wrangler.toml, procedencia permitida APP_ORIGIN en worker/index.js, y URL del Worker en assets/js/config.js tienen que corresponder a tu cuenta. En Cloudflare conecta el repo y configura raíz worker y npx wrangler@latest deploy. Conserva la protección RIS_RATE_LIMITER y el flag de destino público; configura el namespace ID con un valor disponible específico del Worker. No publiques tokens ni cambies el código a proxy de propósito general.

Alternativa para quien trabaja localmente con Node.js: en worker, npx wrangler@latest login y npx wrangler@latest deploy. La configuración del plan y su consumo se revisan en Cloudflare.

## Diagnóstico

- Versión anterior: verifica build de Pages y recarga.
- Falta sección/referencias: verifica Worker 3.2.0. Algunas revistas usan plantillas no reconocidas u ocultan bibliografía en el PDF; usa Editar.
- Rate limit/HTTP: espera, vuelve a probar y comprueba acceso público; no deshabilites protecciones.
- Exportación: corrige errores, selecciona y confirma avisos. El CSV completo es editorial, y el CSV para NEXO se carga con CSV (valores separados por tabulador), nunca como RIS. Los TXT se copian en «Añadir listado de referencias».
