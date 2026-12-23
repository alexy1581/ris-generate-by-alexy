# Exportación CSV — versión 3.3.2

## Dos descargas, una fila por artículo seleccionado

- **CSV completo (Excel):** archivo .csv en UTF-8 con BOM, campos separados por punto y coma, comillas dobles y CRLF. Los valores repetibles (autores, ISSN, descriptores, referencias) se conservan como líneas dentro de una sola celda entrecomillada. Si Excel no separa correctamente las columnas, usa Datos → Desde texto/CSV, codificación UTF-8 y delimitador punto y coma.
- **CSV para NEXO:** UTF-8 sin BOM, tabuladores, CRLF, comillas mínimas y una línea física por artículo. Utiliza el perfil de la prueba 04A (y 06A para la clase), con las cabeceras y valores que funcionaron en la importación de Alexy. No contiene referencias bibliográficas. Los autores y descriptores se separan con punto y coma; los títulos se presentan con dos puntos cuando hay subtítulo o traducción al inglés confirmada y no existe subtítulo ya incorporado. Los campos de resumen y enlace por idioma solo se rellenan para el idioma correspondiente. Los alias de páginas, resumen y enlace se conservan para no alterar la configuración probada. La clase documental no se asignó automáticamente en las pruebas y debe revisarse manualmente en NEXO. Este perfil no constituye especificación oficial ni garantiza todas las revistas/idiomas.

El CSV editorial conserva 31 columnas y los datos completos (incluida bibliografía, para revisión). El CSV NEXO tiene las 64 cabeceras base de la prueba 04A sin las citas y agrega cabeceras por idioma cuando haya otros idiomas confirmados. El orden de los registros es relativo a la selección. Los datos sin confirmar no se inventan. Los archivos se generan aunque haya avisos para facilitar revisión editorial y se protege contra fórmulas de hoja de cálculo. No se intenta importar las referencias mediante CSV: se exportan mediante TXT.

## Columnas del CSV editorial (Excel) en orden

1. Orden
2. Revista
3. ISSN
4. Año
5. Volumen
6. Número
7. Sección editorial
8. Clase documental
9. Tipo de publicación
10. Título
11. Idioma del título
12. Subtítulo publicado
13. Título en inglés
14. Autores
15. Idioma del artículo
16. Idioma ISO 639-2
17. Resumen
18. Idioma del resumen
19. Descriptores
20. Idioma de los descriptores
21. Página inicial
22. Página final
23. Paginación detectada
24. DOI
25. URL del artículo
26. Número de referencias
27. Referencias bibliográficas
28. Estado de referencias
29. Títulos por idioma (JSON)
30. Resúmenes por idioma (JSON)
31. Descriptores por idioma (JSON)

## Paginación

El detector examina los rangos numéricos completos en el ejemplar (agrupa por revista, año, volumen, número). Si todos los registros de un grupo de dos o más artículos tienen rangos completos y arrancan en 1, señala **Independiente probable**. Otros rangos completos que se superponen se señalan como **Solapamiento por revisar**. Si no se detectan campos de página, muestra **Sin paginación detectada**, sin asumir que el artículo esté necesariamente sin paginar. Identificadores electrónicos, paginación romana u otros valores no estrictamente numéricos se conservan sin clasificación automática. Las páginas de RIS y CSV se mantienen originales. La detección es orientativa; NEXO configura la paginación a nivel de ejemplar. La selección no altera el diagnóstico calculado con los datos disponibles de todo el ejemplar.

## Prueba NEXO

1. Inicia una importación nueva y no la grabes definitivamente.
2. Selecciona la revista correspondiente; elige CSV (valores separados por tabulador).
3. Carga el CSV para NEXO.
4. Revisa los campos y el recuento, especialmente secciones, enlaces, idioma y páginas. Asigna manualmente la clase documental. No se esperan referencias en este CSV.
5. En cada artículo, pega el TXT correspondiente en «Añadir listado de referencias». Comprueba los recuentos y evita duplicados antes de grabar.

Fuente: https://fundaciondialnet.unirioja.es/wp-content/uploads/2025/12/Formacion-revistas-02-12-25.pdf#page=43
