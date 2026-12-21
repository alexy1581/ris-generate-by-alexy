# Convenciones de exportación RIS (planificadas)

El generador de etapas posteriores producirá un registro por artículo, con campos RIS según los metadatos disponibles.

Campos previstos:
- `TY` tipo de referencia.
- `TI` título.
- `AU` autores, una línea por autor.
- `JO` título de la revista.
- `VL` volumen.
- `IS` número.
- `PY` año.
- `SP` página inicial.
- `EP` página final.
- `DO` DOI.
- `AB` resumen.
- `KW` palabras clave.
- `LA` idioma.
- `UR` URL del artículo.
- `SN` ISSN.
- `ER` fin de registro.

Cada registro terminará con `ER  - ` y los registros se separarán de forma consistente. Los campos ausentes se omitirán en lugar de inventarse.

La compatibilidad concreta con Dialnet deberá verificarse con archivos de prueba y las instrucciones vigentes de importación de Dialnet antes de considerar finalizada la exportación.
