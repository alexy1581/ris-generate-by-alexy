# RIS GENERATE By Alexy — Etapa 3 (v3.0.0)

Genera un fichero bibliográfico RIS a partir de la URL pública del número de una revista OJS. Proyecto gratuito, licencia MIT.

- Repositorio: https://github.com/alexy1581/ris-generate-by-alexy
- Aplicación: https://alexy1581.github.io/ris-generate-by-alexy/
- Worker: https://ris-generate-by-alexy-worker.alexy1581.workers.dev/

## Actualización rápida (si ya completaste la etapa 2.1)

1. Guarda una copia del repositorio actual (Code → Download ZIP).
2. Descomprime el ZIP de etapa 3. Entra en la carpeta que contiene `index.html`.
3. En GitHub abre tu repositorio y entra en **Add file → Upload files**.
4. Arrastra **index.html, assets, docs, tests, examples y README.md** a la raíz. Conserva cualquier otro archivo propio del repositorio. No arrastres el ZIP ni una carpeta envolvente. El archivo `.nojekyll` y la licencia ya existentes deben mantenerse.
5. Confirma en la rama `main` utilizando el mensaje `Etapa 3: generación RIS para Dialnet`.
6. Espera la publicación de GitHub Pages. Abre la aplicación y pulsa Ctrl+F5. Debe aparecer **Etapa 3 · v3.0.0**.
7. Prueba los enlaces de la sección siguiente.

**No es necesario cambiar Cloudflare.** La carpeta worker de este paquete es una copia del código de etapa 2.1 y su configuración de producción, para instalación completa o respaldo. Si tu Worker funciona, NO vuelvas a subir esa carpeta. La URL real de tu Worker ya está en assets/js/config.js. No se incorporan claves ni secretos.

Si instalas desde cero, sigue [Instalación completa](docs/installation.md).

## Uso

1. Pega la URL del número OJS. Analiza y espera a que termine el proceso.
2. Consulta el listado. Por defecto se seleccionan todos los registros; usa las casillas, el selector de tipo o «Solo este RIS» para escoger uno o varios.
3. Revisa y edita metadatos. El tipo de publicación puede modificarse manualmente cuando la detección automática no lo reconoce.
4. En «Exportar RIS para Dialnet», selecciona el idioma del título/resumen y si deseas conservar traducciones en notas N1. Si no existe título en el idioma elegido, se conserva el principal; si existe título traducido pero no resumen traducido, no se etiqueta el resumen original como traducción.
5. Pulsa **Validar registros**. Corrige errores o deselecciona el registro. Los avisos pueden aceptarse expresamente.
6. Pulsa **Vista previa RIS** para ver el contenido exacto (el navegador muestra saltos LF en el cuadro de texto, pero el archivo y la copia usan CRLF).
7. Pulsa **Descargar RIS**. Se crea un fichero UTF-8 sin BOM en tu equipo, sin enviar los datos editados a otro servicio. No se almacena en el Worker.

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

No se dispone de una prueba real de importación autorizada en NEXO ni de una especificación pública exhaustiva de su mapeo de etiquetas. La salida es RIS estándar, no una certificación oficial de compatibilidad. Los campos N1, idiomas o ISSN múltiples pueden requerir revisión en NEXO.

## Alcance y límites

- Se mantiene la lógica OJS HTML + OAI-PMH de etapa 2.1. Funciona con rutas habituales modernas y algunas rutas con parámetros usadas por versiones anteriores, pero no se garantiza cada versión, tema ni instalación. El Worker solo admite HTTPS público y un conjunto restringido de rutas. No es necesario registrar dominios de revistas.
- El Worker cuenta con controles de rutas, tamaño, redirección, destinos públicos y limitación obligatoria de peticiones. No deshabilites esas protecciones. Los planes gratuitos tienen cuotas y restricciones.
- Un análisis puede incluir hasta 250 artículos; fallos o límites se muestran y exigen confirmación antes de la descarga parcial.
- La clasificación automática depende de información pública de sección/tipo y del título editorial. El Worker existente no proyecta la sección original; si no se deduce el tipo, se muestra «Sin clasificar». Puedes corregirlo en Editar. No se inventan tipos ni apellidos.
- Se preserva el orden de autores y los nombres tal como aparecen, normalizando espacios y comas. Si la fuente no separa apellidos, el usuario debe verificar el orden; no se infiere a partir del último término.
- Los errores obligatorios y los duplicados exactos de URL o DOI bloquean la exportación. La validación es bibliográfica local, no validación de Dialnet ni consulta de DOI/ISSN.
- El software no reconstruye caracteres ya perdidos en la revista; revisa símbolos dudosos. No guarda archivos en un servidor o cuenta. El análisis y las ediciones se conservan solo durante la página abierta.

## Documentación y pruebas

- [Instalación](docs/installation.md)
- [Formato RIS](docs/ris-format.md)
- [Pruebas](docs/testing.md)
- [Ejemplo de sintaxis](examples/ejemplo.ris)

© RIS GENERATE By Alexy. Licencia MIT.
