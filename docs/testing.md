# Pruebas de la etapa 3.3.3

Desde la raíz, con Node.js disponible:

```
node tests/ris.test.cjs
node tests/metadata.test.cjs
node tests/app.test.cjs
node tests/smoke.mjs
node tests/worker-projection.test.mjs
node tests/sections.test.cjs
node tests/csv-pagination.test.cjs
node tests/references.test.cjs
```

La prueba de controles incluye el caso de 15 artículos de 2 secciones con 614 referencias y 2 avisos bibliográficos. Comprueba los tres totales independientes, el mensaje de validación, el comportamiento al seleccionar una sección y la disponibilidad de ambas descargas.

Pruebas locales sin conexión: normalización y formato RIS; idioma y OAI simulado; controles simulados de selección por sección, tipo e individual, edición, CSV NEXO sin citas, TXT individual, ZIP de TXT con CRC32, RIS con citas y bloqueos; límites y rutas del Worker; proyección de secciones y bibliografía mediante eventos HTMLRewriter simulados; grupos y formato. Estas pruebas no usan credenciales NEXO ni el runtime Cloudflare.

Prueba con navegador opcional: instala Playwright y su Chromium según su documentación, ejecuta node tests/browser.cjs (o CHROMIUM_PATH con navegador compatible). Simula revistas y valida controles/descargas. En la sesión de desarrollo de 3.3.3 las ocho pruebas locales de Node.js pasaron; la prueba opcional de navegador no pudo ejecutarse porque faltaba el binario Chromium. Se entrega la prueba para repetirla localmente.

## Prueba de aceptación en los servicios reales

1. Actualiza GitHub Pages y el Worker desde GitHub. El Worker debe mostrar service RESUME GENERATE By Jabes, versión 3.2.0 y rateLimitReady:true.
2. Abre https://www.innovasciencesbusiness.org/index.php/ISB/issue/view/23 . El sumario publicado muestra Editorial (1) y Artículos (5).
3. Selecciona solo Editorial: 1 artículo seleccionado; luego deselecciona todo y marca Artículos: 5. Marca ambas: 6. Desmarca manualmente un artículo y comprueba la casilla parcial de su sección.
4. Revisa cualquier sección no identificada en Editar. Corrige si procede.
5. Exporta RIS normal y RIS con citas (si existen referencias visibles). Comprueba que TY/ER coinciden con selección, UR permanece, SE contiene la sección original de cada artículo en ambos formatos y N1 - References aparece solo en el modo con referencias.
6. Descarga el CSV completo, abre con separador punto y coma y verifica las 31 columnas. Descarga CSV para NEXO y usa la opción CSV (valores separados por tabulador); revisa revista, páginas, títulos, idioma, autores, enlace y sección antes de grabar. La clase documental es manual. Descarga el ZIP de TXT y verifica un archivo por artículo seleccionado, abre cada TXT y copia su listado en NEXO; no se esperan citas desde el CSV.
7. Prueba también https://revistas.unica.cu/index.php/regu/issue/view/155 (15 artículos en prueba anterior; disponibilidad externa variable).
8. Revisa los registros en NEXO sin cargar dos veces el mismo volumen. El enlace puede no mapearse en RIS con citas; verifica también si SE asigna automáticamente las secciones. Usa CSV como apoyo.

Los ejemplos son sintéticos, no deben cargarse en catálogos oficiales.
