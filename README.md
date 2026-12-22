# RIS GENERATE By Alexy — Etapa 3.1 (v3.1.0)

Genera un fichero bibliográfico RIS a partir de la URL pública del número de una revista OJS. Proyecto gratuito, licencia MIT.

- Repositorio: https://github.com/alexy1581/ris-generate-by-alexy
- Aplicación: https://alexy1581.github.io/ris-generate-by-alexy/
- Worker: https://ris-generate-by-alexy-worker.alexy1581.workers.dev/

## Actualización rápida (si ya completaste la etapa 2.1)

1. Guarda una copia del repositorio actual (Code → Download ZIP).
2. Descomprime el ZIP de etapa 3.1. Entra en la carpeta que contiene `index.html`.
3. En GitHub abre tu repositorio y entra en **Add file → Upload files**.
4. Arrastra **index.html, assets, docs, tests, examples y README.md** a la raíz. Conserva cualquier otro archivo propio del repositorio. No arrastres el ZIP ni una carpeta envolvente. El archivo `.nojekyll` y la licencia ya existentes deben mantenerse.
5. Confirma en la rama `main` utilizando el mensaje `Etapa 3.1: idiomas y clase RIS`.
6. Espera la publicación de GitHub Pages. Abre la aplicación y pulsa Ctrl+F5. Debe aparecer **Etapa 3 · v3.1.0**.
7. Prueba los enlaces de la sección siguiente.

**No es necesario cambiar Cloudflare.** La carpeta worker de este paquete es una copia del código de etapa 2.1 y su configuración de producción, para instalación completa o respaldo. Si tu Worker funciona, NO vuelvas a subir esa carpeta. La URL real de tu Worker ya está en assets/js/config.js. No se incorporan claves ni secretos.

Si instalas desde cero, sigue [Instalación completa](docs/installation.md).

## Uso

1. Pega la URL del número OJS. Analiza y espera a que termine el proceso.
2. Consulta el listado. Por defecto se seleccionan todos los registros; usa las casillas, el selector de tipo o «Solo este RIS» para escoger uno o varios.
3. Revisa y edita metadatos. El tipo de publicación puede modificarse manualmente cuando la detección automática no lo reconoce.
4. En «Exportar RIS para Dialnet», elige el código de idioma (por defecto SPA/ENG/POR). La aplicación usa el idioma REAL del artículo, no el idioma de la interfaz ni de una traducción. Comprueba el resumen y los descriptores en el panel Editar, donde puedes etiquetar las variantes; por ejemplo, `es | educación`. Solo AB y KW del idioma confirmado se exportan como campos principales. Las variantes de otro idioma se pueden guardar opcionalmente en N1 (desactivado por defecto).
5. En la misma sección, deja marcada la casilla M3 si deseas probar la clase del artículo en NEXO. En Artículo/Investigación/Revisión se escribe M3 - Artículo; para Editorial, M3 - Editorial. En otros tipos o sin clasificar no se inventa una clase. Esta opción y los códigos de idioma son una prueba de interoperabilidad, no un mapeo certificado por Dialnet.
6. Pulsa **Validar registros**. Corrige errores o deselecciona el registro. Los avisos pueden aceptarse expresamente.
7. Pulsa **Vista previa RIS** para ver el contenido exacto (el navegador muestra saltos LF en el cuadro de texto, pero el archivo y la copia usan CRLF).
8. Pulsa **Descargar RIS**. Se crea un fichero UTF-8 sin BOM en tu equipo, sin enviar los datos editados a otro servicio. No se almacena en el Worker.

## Enlaces para pruebas

Pruebas de etapa 2 realizadas previamente con ambos números:
- https://revistas.unica.cu/index.php/regu/issue/view/155 — 15 registros esperados.
- https://www.innovasciencesbusiness.org/index.php/ISB/issue/view/23 — 6 registros esperados (incluida una editorial).

En la etapa 3 se probaron automáticamente ficheros sintéticos equivalentes de 15 y 6 registros; se debe repetir la prueba con las revistas reales tras actualizar GitHub Pages.

## Importar en Dialnet

Con una cuenta editorial habilitada, entra en https://dialnet.unirioja.es/nexo/. La documentación de Fundación Dialnet (formación de revistas, diciembre de 2025, página 43) muestra una opción de importación RIS desde fichero.

- Localiza **Importar datos → Importar revistas → Subir fichero de carga**.
- Selecciona la revista correcta, elige **RIS** como formato y adjunta el fichero descargado.
- Revisa el resultado de importación (títulos, autores, año, revista, volumen, número, páginas/e-locadores, DOI, ISSN, resumen y palabras clave) antes de confirmar cualquier incorporación al catálogo.
- No selecciones «RIS con citas»: esta aplicación exporta registros descriptivos, no bibliografías citadas.
- El ejemplo incluido contiene datos ficticios: úsalo solo para inspeccionar la sintaxis, no para crear registros reales.

Fuente oficial: https://fundaciondialnet.unirioja.es/wp-content/uploads/2025/12/Formacion-revistas-02-12-25.pdf#page=43

En la prueba real de etapa 3.0, el usuario informó de idioma y clase vacíos, resumen inglés en artículos españoles y descriptores sin idioma. Se verificó en el RIS adjuntado que los 15 registros tenían LA es-es, resumen inglés en AB y resumen español en N1, y mezclaban KW. La actualización 3.1 corrige la selección y validación; usa LA SPA por defecto (la guía de NEXO muestra códigos SPA/ENG) y M3 Artículo como prueba. No se dispone aún de una prueba real aceptada de la etapa 3.1 ni de una especificación pública exhaustiva de su mapeo de etiquetas.  La salida es RIS estándar, no una certificación oficial de compatibilidad. Los campos N1, LA, M3 y el idioma de los descriptores pueden requerir revisión o asignación manual en NEXO. Si LA SPA no se reconoce, prueba es o Español. RIS carece de una etiqueta universal para el idioma de cada KW; no se antepone un código al texto del descriptor porque contaminaría el término.

## Alcance y límites

- Se mantiene la lógica OJS HTML + OAI-PMH de etapa 2.1. Funciona con rutas habituales modernas y algunas rutas con parámetros usadas por versiones anteriores, pero no se garantiza cada versión, tema ni instalación. El Worker solo admite HTTPS público y un conjunto restringido de rutas. No es necesario registrar dominios de revistas.
- El Worker cuenta con controles de rutas, tamaño, redirección, destinos públicos y limitación obligatoria de peticiones. No deshabilites esas protecciones. Los planes gratuitos tienen cuotas y restricciones.
- Un análisis puede incluir hasta 250 artículos; fallos o límites se muestran y exigen confirmación antes de la descarga parcial.
- No se considera que html lang u og:locale prueben el idioma del texto completo. Si los metadatos no permiten conocer el idioma o si no se puede confirmar el idioma de un resumen/descriptor, se solicita corregirlo en Editar. La clasificación automática depende de información pública de sección/tipo y del título editorial. El Worker existente no proyecta la sección original; si no se deduce el tipo, se muestra «Sin clasificar». Puedes corregirlo en Editar. No se inventan tipos ni apellidos.
- Se preserva el orden de autores y los nombres tal como aparecen, normalizando espacios y comas. Si la fuente no separa apellidos, el usuario debe verificar el orden; no se infiere a partir del último término.
- Los errores obligatorios y los duplicados exactos de URL o DOI bloquean la exportación. La validación es bibliográfica local, no validación de Dialnet ni consulta de DOI/ISSN.
- El software no reconstruye caracteres ya perdidos en la revista; revisa símbolos dudosos. No guarda archivos en un servidor o cuenta. El análisis y las ediciones se conservan solo durante la página abierta.

## Documentación y pruebas

- [Instalación](docs/installation.md)
- [Formato RIS](docs/ris-format.md)
- [Pruebas](docs/testing.md)
- [Ejemplo de sintaxis](examples/ejemplo.ris)

© RIS GENERATE By Alexy. Licencia MIT.
