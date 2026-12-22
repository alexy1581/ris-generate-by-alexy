# Protocolo de pruebas — v3.1.0

## Pruebas automáticas ejecutadas

Desde la raíz del proyecto, con Node.js:

    node tests/ris.test.cjs
    node tests/app.test.cjs
    node tests/smoke.mjs
    node tests/metadata.test.cjs

Resultados: aprobadas las cuatro pruebas. Se verificó también la sintaxis de los archivos JavaScript de la interfaz. Se comprobaron:
- RIS con 15 y 6 registros sintéticos, UTF-8, CRLF, etiquetas TY/ER, nombres seguros.
- Normalización de caracteres, autores, DOI, palabras clave y variantes de idioma.
- Validación, duplicados DOI/URL, avisos, prevención de etiquetas introducidas mediante saltos de línea.
- Flujo de selección por tipo, edición, generación de Blob, descarga y confirmación de análisis parcial mediante DOM simulado.
- Pruebas de seguridad del Worker con respuestas simuladas (el Worker de etapa 2.1 no ha cambiado).

## Prueba integral de navegador incluida

El script tests/browser.cjs analiza dos números ficticios de 15 y 6 registros, descarga los ficheros y comprueba los bytes, el idioma y otros controles. El navegador Chromium no estaba disponible en el entorno de desarrollo de esta entrega; esta prueba se entrega preparada, pero no se pudo ejecutar allí.

Para ejecutarla localmente, instala Node.js y desde la raíz del proyecto:

    npm install --no-save playwright
    npx playwright install chromium
    node tests/browser.cjs

La captura predeterminada se guarda en el directorio temporal; puedes configurar SCREENSHOT_PATH. El proyecto no depende de Playwright para funcionar en GitHub Pages.

## Pruebas de aceptación en producción

1. Abre la versión publicada después del despliegue.
2. Introduce https://revistas.unica.cu/index.php/regu/issue/view/155. Comprueba que se detecten 15 registros (si el número no ha cambiado).
3. Marca todos; revisa los avisos y descarga el archivo. Comprueba que contiene 15 líneas TY y 15 líneas ER.
4. Repite con https://www.innovasciencesbusiness.org/index.php/ISB/issue/view/23. Debe detectar 6 registros (incluida una editorial).
5. Selecciona solo un artículo; confirma el idioma real en Editar. Comprueba LA SPA, M3 Artículo (si corresponde), AB y KW en español y que no se generen registros duplicados.
6. Edita un título, vuelve a generar el archivo y verifica la edición. Elimina el autor temporalmente; la descarga debe quedar bloqueada. Restaura los autores.
7. Prueba en Firefox o Chrome y un dispositivo móvil.
8. En NEXO (con permiso editorial), carga uno de los ficheros reales como RIS y revisa los campos en la etapa anterior a confirmar la incorporación. Si existe cualquier diferencia, comparte un RIS aceptado o la captura de la vista previa para ajustar el mapeo de campos.

La aceptación de los códigos LA, el campo M3 y la asignación de idioma a descriptores en NEXO sigue pendiente. En etapa 3.0 el fichero real del usuario tenía 15 registros con LA es-es, AB en inglés y N1 con resumen español. La corrección se probó con un caso simulado de extracción OAI que reproduce exactamente ese orden de idiomas. La prueba del navegador de esta versión tampoco pudo ejecutarse por no disponer de Chromium. Las dos revistas sí fueron probadas en la etapa 2 anterior.
