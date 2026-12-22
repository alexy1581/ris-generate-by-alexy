# Exportación RIS — etapa 3.1

## Campos principales

| Etiqueta | Campo |
|---|---|
| TY | JOUR (referencia de revista) |
| M3 | Tipo de trabajo, Artículo o Editorial según clasificación. Omitido si no se conoce. Es una prueba de mapeo de clase NEXO, no garantía. |
| TI | Título en el idioma del artículo cuando existe variante confirmada |
| AU | Autor, una línea por persona |
| T2 | Revista |
| PY | Año |
| VL, IS | Volumen y número |
| SP, EP | Paginación |
| SN | ISSN |
| DO, UR | DOI y URL |
| LA | Idioma del artículo. Por defecto SPA / ENG / POR; se puede probar es / en / pt o Español / Inglés / Portugués |
| AB | Resumen en el idioma confirmado del artículo |
| KW | Una palabra clave por línea, del idioma confirmado |
| N1 | Notas opcionales de variantes (desactivadas por defecto) |
| ER | Cierre |

Se conservan UTF-8 sin BOM, CRLF y un registro por artículo. No se añaden prefijos de idioma al texto KW, porque cambiarían los descriptores. No existe una etiqueta RIS universal por descriptor para indicar su idioma; se debe comprobar si NEXO usa LA para asignarlo. Si no, se necesita su mapeo específico o la edición manual.

La guía de Fundación Dialnet muestra códigos SPA y ENG para idiomas de los metadatos (https://fundaciondialnet.unirioja.es/wp-content/uploads/2025/12/Formacion-revistas-02-12-25.pdf). No publica el mapeo del importador RIS. M3 es una etiqueta RIS de tipo de trabajo; no se ha confirmado que NEXO la use en su campo clase. Si los campos persisten vacíos, solicita a Dialnet un fichero de entrada correctamente importado o documentación de Dialnet Journal.

La extracción conserva idiomas explícitos de los metadatos HTML y Dublin Core xml:lang. Cuando OAI declara el idioma de un mismo texto, prevalece sobre una atribución HTML no confirmada. No se confunde el idioma de las traducciones con el del artículo. Los resúmenes y descriptores sin idioma confirmado requieren revisión; si hay variantes pero ninguna coincide, la descarga se bloquea hasta corregir. No se traducen ni se inventan metadatos.

Para corregir manualmente, abre Editar, confirma el idioma real del artículo, el del título, el resumen en ese idioma y el idioma de dicho resumen. Etiqueta las palabras clave una por línea como `es | educación`. Selecciona la clase si la fuente no la ofrece. Guarda, valida y revisa el RIS.

El ejemplo de la carpeta examples es sintético; no lo incorpores a un catálogo real.
