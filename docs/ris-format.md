# RIS normal y con citas (3.2)

Un registro por artículo seleccionado; UTF-8 sin BOM, CRLF, comienza TY y termina ER. Campos principales: TY JOUR, M3 Artículo/Editorial si conocido y activado, TI título y subtítulo publicado/alternativo inglés opcional, AU uno por autor, T2 revista, PY año, VL volumen, IS número, SP/EP páginas, SN ISSN, DO DOI, UR página del artículo, LA código de idioma, AB resumen y KW descriptores del idioma real confirmado.

## RIS con citas

Tras KW, antes de ER, un bloque de N1 - References: con una referencia por línea, separado por punto y coma y espacio, sin separador tras la última. Patrón comprobado por Alexy en una prueba de NEXO con 34 referencias. No se insertan otras notas N1 en este modo. No se inventan referencias faltantes.

```ris
TY  - JOUR
TI  - Ejemplo sintético
N1  - References: Autor A (2022). Primera obra;
Autor B (2023). Segunda obra
ER  -
```

El importador de RIS con citas omitió UR en pruebas reales; el RIS normal sí lo reconoció. Ambos modos conservan UR. No se afirma una solución automática a esta diferencia.

## Secciones editoriales

Se extrae el nombre original, se permite editarlo y seleccionar una o varias secciones. El CSV auxiliar incluye la sección y enlaces del subconjunto; no es un formato de importación Dialnet. El usuario puede guardar la sección como nota N1 en RIS normal (opcional y no confirmado como mapeo a sección NEXO). No se usa M3 para guardar una sección; M3 se deja para tipo documental.

AB/KW se exportan en el idioma confirmado de la obra; otros idiomas se conservan para edición. No se anteponen códigos a KW. Nota de variantes en N1 solo en RIS normal. Un título alternativo inglés confirmado o subtítulo publicado puede concatenarse en TI (opcional). 
