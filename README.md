# RIS GENERATE By Alexy — Etapa 2.1, acceso público

Esta actualización reemplaza el intermediario de la Etapa 2. Los usuarios pueden introducir dominios HTTPS de revistas desconocidas, sin que el administrador tenga que registrarlos previamente. Conserva la interfaz de GitHub Pages, los archivos de assets y la URL del Worker existente.

## Qué archivos reemplazar en GitHub

Sube el contenido de este paquete a la raíz de `alexy1581/ris-generate-by-alexy`. Se actualizan README.md, worker/index.js, worker/wrangler.toml, docs/installation.md, docs/testing.md y tests/smoke.mjs. NO borres ni vuelvas a subir la carpeta assets. Conserva especialmente assets/js/config.js y la URL real que ya configuraste allí. Subir los archivos a GitHub no despliega el Worker: haz uno de los procedimientos siguientes.

## Opción A — Panel de Cloudflare

1. Abre https://dash.cloudflare.com/ y selecciona el Worker existente. Copia su nombre exacto.
2. En Edit code, sustituye todo el código por worker/index.js y despliega.
3. En Settings, Variables and Secrets, elimina ALLOWED_HOSTS si existe (el código nuevo no lo usa).
4. Si tu panel ofrece un binding de tipo **Rate Limiting**, configúralo así: nombre RIS_RATE_LIMITER, namespace ID 20261221 (elige uno que no compartas con otro Worker), límite 120, periodo 60 segundos. Si no aparece esa opción, utiliza la opción B mediante Wrangler.
5. En Settings → Runtime, establece la fecha de compatibilidad 2026-12-21 y añade el flag global_fetch_strictly_public (si la interfaz no permite editarlo, usa la opción B).
6. Aplica y despliega los cambios de producción. Abre la URL base del Worker. Debe mostrar mode: public_ojs, status: ready y rateLimitReady: true. Si status: configure_rate_limiter, no está lista la protección. No desactives la comprobación.

## Opción B — Despliegue con Wrangler (configuración reproducible)

Si no puedes configurar el binding o el flag desde el panel, esta opción los configura utilizando wrangler.toml.

1. Instala Node.js LTS desde https://nodejs.org/en/download si no lo tienes.
2. Descomprime este ZIP. Abre `worker/wrangler.toml` en el Bloc de notas. Cambia SOLO el valor de `name` si el nombre de tu Worker en Cloudflare es distinto de `ris-generate-by-alexy-worker`. Guarda el archivo.
3. Abre la carpeta worker descomprimida en el Explorador de Windows. Escribe `cmd` en la barra de direcciones y pulsa Enter. En la ventana debe verse la ruta de esa carpeta.
4. Ejecuta `node -v` y `npm -v` para comprobar la instalación.
5. Ejecuta `npx wrangler@latest login`. Si pregunta si deseas instalar el paquete, escribe y y pulsa Enter. Autoriza Wrangler en tu cuenta Cloudflare desde el navegador.
6. Ejecuta `npx wrangler@latest deploy`. Si gestionas varias cuentas, selecciona la cuenta que contiene el Worker que ya usas. Verifica el nombre y cualquier aviso antes de confirmar la publicación. Wrangler instala el código, el binding y el flag desde el archivo de configuración.
7. Comprueba que la dirección workers.dev coincide con la que tenías antes. Si cambia, actualiza `workerUrl` en `assets/js/config.js` en GitHub.

## Comprobación

Abre la URL base del Worker: debe devolver un JSON parecido a:

```json
{"ok":true,"service":"RIS GENERATE By Alexy","status":"ready","mode":"public_ojs","rateLimitReady":true}
```

Visita https://alexy1581.github.io/ris-generate-by-alexy/ y prueba números reales de dos revistas con dominios distintos. Usa URLs de número, no la página de portada: /issue/view/ID.

## Controles y límites

- El Worker ya no necesita ALLOWED_HOSTS. Solo admite dominios HTTPS públicos, rutas de números/artículos OJS y operaciones OAI Identify/GetRecord.
- Bloquea IP literales, credenciales, puertos no estándar, rutas administrativas, parámetros inesperados y redirecciones fuera del dominio (excepto cambio de www).
- Cloudflare bloquea destinos privados/reservados en su salida de red global; el flag global_fetch_strictly_public aplica el encaminamiento público en la misma zona.
- El intermediario conserva solo etiquetas bibliográficas y enlaces OJS en el HTML y limita las respuestas. El XML OAI se comprueba y limita antes de retornarse. No proporciona páginas web completas como proxy genérico. La detección no garantiza que todos los sitios sean realmente OJS.
- El binding de límite de peticiones es obligatorio; se limita aproximadamente a 120 peticiones por minuto por IP y por host en una ubicación de Cloudflare. El Origin permitido limita uso desde navegadores, pero no autentica a usuarios. Los límites son aproximados y el riesgo de abuso de un servicio público no desaparece. Supervisa errores y consumo en Cloudflare.
- La cuota del plan Free es de 100000 peticiones diarias por cuenta; un número puede consumir varias peticiones por artículo. Mantén el plan gratuito y respeta las restricciones de acceso de las revistas.
- No se garantiza el funcionamiento de todas las revistas: HTTPS, plantillas, CORS/redirección, seguridad del sitio y metadatos disponibles condicionan la compatibilidad. Se mantiene la Etapa 2: la descarga RIS aún no está implementada.
- Pruebas ejecutadas: sintaxis y pruebas unitarias con respuestas simuladas. La extracción mediante HTMLRewriter necesita verificarse en el Worker desplegado. No se ha probado la integración con revistas reales.

Documentación oficial:
https://developers.cloudflare.com/workers/runtime-apis/fetch/
https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
https://developers.cloudflare.com/workers/platform/limits/
