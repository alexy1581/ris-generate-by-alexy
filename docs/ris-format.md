# Exportación RIS de la etapa 3

Cada registro comienza con TY y acaba con ER. Los campos tienen un código de dos caracteres y el separador literal de dos espacios, guion y espacio. Un registro por artículo, separados por una línea vacía. Codificación UTF-8 sin BOM y saltos CRLF. El nombre del archivo se crea a partir de la revista, año, volumen, número y cantidad, sin caracteres incompatibles con Windows.

| Etiqueta | Campo |
|---|---|
| TY | JOUR |
| TI | Título principal/elegido |
| AU | Un autor por línea, en el orden publicado |
| T2 | Nombre de la revista |
| PY | Año |
| VL | Volumen |
| IS | Número |
| SP | Primera página o e-locator |
| EP | Última página, si existe |
| SN | ISSN, una línea por identificador |
| DO | DOI sin prefijo de URL |
| UR | URL pública del artículo |
| LA | Idioma (código de la fuente normalizado, p. ej. es-es) |
| AB | Resumen del idioma elegido |
| KW | Una palabra clave por línea |
| N1 | Notas opcionales con títulos y resúmenes alternativos e idioma |
| ER | Fin del registro |

Las categorías (investigación, revisión, editorial, otro, sin clasificar) se usan para seleccionar artículos en la interfaz; todos son referencias de revista TY JOUR. No se añaden etiquetas no estándar para categorías.

Se omiten campos vacíos. Se eliminan duplicados exactos de autores/palabras clave y variantes idénticas en un mismo idioma. Las notas N1 preservan variantes distintas sin repetir artículos. Si no hay título traducido se usa el original; si hay título pero no resumen traducido, este queda en N1 opcional si está disponible. Las palabras clave se exportan de las fuentes consultadas, sin atribuirles idiomas no declarados.

La normalización deshace hasta tres niveles de entidades HTML, elimina etiquetas conocidas de formato, compacta espacios/control y usa Unicode NFC. Se evita que un salto de línea introducido en un campo cree una etiqueta RIS adicional. No se inventan apellidos, DOI, ni datos bibliográficos.

La Fundación Dialnet muestra RIS como formato de carga en NEXO (https://fundaciondialnet.unirioja.es/wp-content/uploads/2025/12/Formacion-revistas-02-12-25.pdf#page=43). Su mapeo exacto no se ha verificado; por ejemplo, N1 puede no importarse. El usuario debe revisar la vista previa de importación. Un ejemplo RIS general se encuentra en https://docs.fileformat.com/misc/ris/.

El fichero examples/ejemplo.ris usa datos inventados para ilustrar la estructura. No debe cargarse en la revista real.
