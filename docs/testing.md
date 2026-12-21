# Pruebas manuales
1. Abre el sitio publicado.
2. Prueba una URL inválida y comprueba que se muestra un error.
3. Prueba un número OJS público de una revista autorizada en el Worker.
4. Comprueba los enlaces detectados contra el índice del número, incluidos artículos con PDF/HTML.
5. Verifica los títulos, múltiples autores, DOI, ISSN, año y páginas.
6. Edita un artículo, desmarca otro y ejecuta la validación.
7. Verifica otro número con y sin OAI-PMH. Un Identify exitoso no garantiza que haya GetRecord utilizable.
8. Si falla una revista, registra dirección, mensaje y tema OJS, sin compartir credenciales.

## Prueba automatizada
Con Node.js 18 o superior, ejecuta desde la raíz: `node tests/smoke.mjs`. No instala dependencias ni necesita Internet.
