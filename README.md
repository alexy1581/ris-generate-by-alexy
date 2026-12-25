# RESUME GENERATE By Jabes — Etapa 3.3.3 (v3.3.3)

Herramienta gratuita y de código abierto (MIT) para preparar RIS, CSV y listados TXT de números publicados con OJS. Los ficheros se generan en el navegador.

- Repositorio: https://github.com/alexy1581/ris-generate-by-alexy
- Aplicación: https://alexy1581.github.io/ris-generate-by-alexy/
- Worker: https://ris-generate-by-alexy-worker.alexy1581.workers.dev/

## Novedades

- **Versión 3.3.3:** nueva identidad RESUME GENERATE By Jabes. La aplicación y el Worker conservan las mismas direcciones, configuración y funciones de exportación de la versión 3.3.2. Se conserva el aviso original de derechos de autor de la licencia MIT.

- Resumen visual con tres totales separados: secciones editoriales identificadas, artículos seleccionados y referencias bibliográficas detectadas. Los avisos bibliográficos se distinguen de los avisos generales y solo condicionan el RIS con referencias.

- Detecta las **secciones originales** del sumario y/o de la página del artículo, incluidas las consultadas a través del Worker.
- Permite seleccionar una, varias o todas las secciones; las casillas muestran artículos seleccionados/total. Las selecciones por sección, tipo e individuales se sincronizan. Si no se detecta una sección, se agrupa en «Sin sección identificada» y se puede corregir en Editar.
- Exporta los artículos seleccionados con dos botones: RIS sin referencias y RIS con referencias. Ambos conservan la sección editorial original en SE.
- Detecta bibliografías públicas HTML de OJS en plantillas habituales y permite editar las referencias (una por línea). Si no se detectan referencias no se presume que no existan: revisa el artículo y el aviso.
- Conserva el subtítulo publicado o título inglés confirmado cuando está disponible, automáticamente.
- Exporta CSV editorial completo para Excel (punto y coma, UTF-8 BOM) y CSV tabulado para NEXO (UTF-8 sin BOM). El CSV NEXO usa la estructura probada por Alexy (04A/06A), incluye secciones y no contiene referencias. La clase documental no se asignó automáticamente en las pruebas.
- Descarga un TXT de referencias desde cada fila o un ZIP con un TXT por artículo seleccionado. Cada referencia ocupa una línea, separada de la siguiente por una línea en blanco (CRLF doble, UTF-8, sin BOM y sin saltos finales). Los archivos de artículos sin referencias recuperadas quedan vacíos, nunca insertan texto de relleno.
- Detecta posibles casos de paginación independiente, rangos solapados y ausencia de páginas. Nunca modifica SP/EP ni inventa numeración.
- Conserva revisión multilingüe de AB/KW, detección de DOI/URL duplicados, validación y vista previa.

## Actualización del despliegue

1. Guarda una copia del repositorio actual: **Code → Download ZIP**.
2. Descomprime el ZIP nuevo y entra a la carpeta que contiene index.html.
3. Abre el repositorio en la rama main; **Add file → Upload files**.
4. Sube index.html, assets, docs, tests, examples, worker y README.md a la raíz (no el ZIP ni una carpeta envolvente). Conserva .nojekyll y LICENSE; si no existen, añádelos.
5. Confirma el commit «Etapa 3.3.3: nueva identidad RESUME GENERATE By Jabes».
6. Espera GitHub Pages (Actions) (publicación automática). Cloudflare actualizará el Worker desde GitHub con el nuevo nombre de servicio; su configuración y lógica permanecen intactas.
7. En Cloudflare, conserva la conexión Git a alexy1581/ris-generate-by-alexy en main, directorio worker y comando npx wrangler@latest deploy. No cambies ni desactives el rate limiter ni el flag global_fetch_strictly_public.
8. Verifica que el endpoint Worker muestre service RESUME GENERATE By Jabes, status ready, mode public_ojs, version 3.2.0 y rateLimitReady true. Si no aparece la versión, revisa Deployments/Builds y el último commit.
9. Abre GitHub Pages, recarga Ctrl+F5, y comprueba la versión 3.3.3.

Más detalles en [Instalación](docs/installation.md). El archivo wrangler.toml conserva el nombre, fecha de compatibilidad y protecciones de la etapa anterior.

## Uso

1. Pega la URL pública del número (/issue/view/ID) y analiza.
2. En **Secciones editoriales**, deselecciona todas y elige las que necesites (o conserva todas). El listado indica el nombre original y el número seleccionado. Puedes combinar varias secciones o desmarcar artículos individualmente. El selector por tipo cambia la selección; las casillas de sección se actualizan.
3. Si una sección no está identificada, pulsa Editar en el artículo, completa el campo Sección original y guarda. Si hace falta, confirma también el tipo de publicación.
4. Revisa las referencias detectadas (una por línea), corrige o confirma que el artículo no tiene referencias. Revisa idioma, resumen y descriptores.
5. Elige **RIS sin referencias** o **RIS con referencias**. El código SPA/ENG/POR, el subtítulo publicado o título inglés confirmado, el tipo documental M3 y la sección original SE se incorporan automáticamente cuando están disponibles.
6. Valida los registros seleccionados. Los errores bloquean RIS; los avisos/resultado parcial requieren confirmación.
7. Revisa la vista previa y descarga el RIS. En Exportar CSV descarga el CSV completo para revisión o CSV para NEXO. En Referencias bibliográficas en TXT, descarga el ZIP o usa TXT referencias en la fila de un artículo. Abre el TXT y pega sus líneas en «Añadir listado de referencias» del artículo correspondiente en NEXO. Consulta [Formato CSV](docs/csv-format.md) y [Referencias TXT](docs/references-txt.md).

## Importación en Dialnet NEXO

La prueba real de Alexy con un mismo RIS verificó: el modo RIS normal reconoce UR, pero no las referencias; RIS con citas reconoce las 34 referencias del artículo de prueba, pero omite UR. No se ha encontrado una codificación de UR que resuelva esto en ese importador. Ambos exportadores conservan la URL. Se recomienda no importar dos veces el mismo número, para evitar duplicados; revisa los enlaces con el CSV y complétalos manualmente en NEXO si el flujo lo permite. La clase M3 (Artículo, Editorial) no tiene un mapeo confirmado; en pruebas de Alexy, NEXO no incorporó las secciones editoriales desde SE. En las pruebas CSV 04A/06A, NEXO asignó las secciones, título/subtítulo, idioma, autores, páginas, DOI, resumen, descriptores y enlace. La clase documental y las citas no se asignaron. El CSV NEXO conserva las cabeceras y representación validadas de esos campos, sin citas; la clase requiere revisión manual. No es una certificación de compatibilidad para todas las revistas.

La sección editorial se utiliza para seleccionar registros y se conserva en SE de cada registro de ambos RIS y en el CSV. N1 queda reservado para el bloque de referencias en modo con citas. No está documentado un campo RIS que Dialnet NEXO use para asignar automáticamente la sección de su catálogo. Sección original y tipo documental son conceptos distintos.

- En NEXO: Importar datos → Importar revistas → Subir fichero de carga. Selecciona revista y modalidad correspondiente.
- Revisa antes de confirmar la incorporación.

Documentación pública: https://fundaciondialnet.unirioja.es/wp-content/uploads/2025/12/Formacion-revistas-02-12-25.pdf#page=43

## Pruebas sugeridas

- https://www.innovasciencesbusiness.org/index.php/ISB/issue/view/23 (secciones publicadas Editorial y Artículos, 1 y 5 respectivos).
- https://revistas.unica.cu/index.php/regu/issue/view/155 (15 artículos en prueba anterior).

Los tests incluidos simulan números y eventos de HTMLRewriter; no certifican cada tema y versión OJS ni el importador privado NEXO. Prueba con revistas reales tras actualizar GitHub Pages.

## Alcance y límites

- Rutas OJS modernas y algunas rutas antiguas con parámetros; no se garantiza cada versión o tema. Worker HTTPS pública, sin lista fija de dominios; mantiene restricciones de destino, ruta, redirección, tamaño y rate limit. Los planes gratuitos tienen cuotas.
- El Worker no devuelve HTML remoto activo: proyecta solo metadatos, enlaces, secciones y texto bibliográfico escapado. No descarga PDF ni extrae bibliografías de PDF; si las referencias están ocultas, solo en galera, están mal estructuradas o no son accesibles, deben revisarse/introducirse manualmente. 
- Máximo 250 artículos por análisis; si falla el acceso a algunos, el resultado es parcial. Selección se conserva durante la sesión de página, no entre recargas.
- No se inventan idioma, autor, sección, DOI ni referencias. Normalización de metadatos y edición manual. Se bloquean duplicados exactos de DOI o URL entre seleccionados.
- No se extraen todos los números de un año/volumen automáticamente: se analiza la URL concreta de un número publicado.
- La validación es local y no es una certificación oficial Dialnet.

[Instalación](docs/installation.md) · [Formato RIS](docs/ris-format.md) · [Formato CSV](docs/csv-format.md) · [Referencias TXT](docs/references-txt.md) · [Pruebas](docs/testing.md)

© RESUME GENERATE By Jabes. Licencia MIT.
