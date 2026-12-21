# RIS GENERATE By Alexy — Etapa 2

Herramienta gratuita de apoyo editorial. Esta versión analiza un número OJS, encuentra enlaces de artículos y recupera metadatos de sus páginas públicas. Conserva la estructura de la etapa 1 y está preparada para publicar en GitHub Pages.

## Actualizar tu página (alexy1581)

1. Descomprime el ZIP. Entra en la carpeta extraída que contiene directamente `index.html`.
2. Abre https://github.com/alexy1581/ris-generate-by-alexy.
3. Pulsa **Add file → Upload files**. Arrastra todos los archivos y carpetas (no subas el ZIP). Confirma en la rama `main` con el mensaje «Etapa 2: extracción OJS». Los archivos del mismo nombre se reemplazarán.
4. Mantén GitHub Pages en `main` y `/ (root)`. Espera el despliegue y visita https://alexy1581.github.io/ris-generate-by-alexy/.
5. Abre una página pública de número OJS. Ejemplo de estructura (no es una revista real): `https://revista.ejemplo.org/index.php/revista/issue/view/25`.

## Cloudflare Worker: conexión cuando el navegador bloquea CORS

El acceso directo se intenta primero. Muchos OJS no permiten CORS y entonces se necesita el intermediario.

1. Entra en https://dash.cloudflare.com/ y crea o inicia sesión en tu cuenta gratuita.
2. Abre **Workers & Pages** y crea un Worker con nombre `ris-generate-by-alexy-worker`. Los nombres exactos de los botones pueden variar.
3. Despliega la plantilla inicial. Abre el editor de código y reemplaza su contenido por **todo** el contenido de `worker/index.js`. Guarda y despliega.
4. En la configuración del Worker, busca **Variables and Secrets**. Crea la variable de texto `ALLOWED_HOSTS`. Su valor debe contener los dominios de revistas públicas que deseas consultar, separados por comas y sin https:// ni rutas. Ejemplo ilustrativo: `revista.ejemplo.org,revistas.otrauniversidad.org`. Usa dominios reales y confiables. Si la revista redirige a otro host legítimo, añade también ese host.
5. Copia la URL real del Worker que termina en `.workers.dev`. Al abrir esa URL debe aparecer un JSON con `status: "ready"` y, tras añadir dominios, `configured: true`.
6. En GitHub, abre `assets/js/config.js`, pulsa el lápiz para editar, y coloca la URL como valor de `workerUrl`, dentro de las comillas. Ejemplo ficticio: `workerUrl: "https://ris-generate-by-alexy-worker.tucuenta.workers.dev",`
7. Confirma los cambios y espera el nuevo despliegue de GitHub Pages. Prueba con la URL real de la revista.

El Worker solo admite la procedencia web de `https://alexy1581.github.io` y los dominios exactos configurados en `ALLOWED_HOSTS`. No permite IP literales, credenciales, puertos personalizados ni rutas arbitrarias; verifica cada redirección y limita el tamaño y el tiempo de respuesta. El encabezado Origin no es autenticación: la lista explícita de dominios es una protección importante. No añadas dominios desconocidos. Mantén el plan Free; está sujeto a cuotas. Las URLs consultadas se envían a la revista y, si se usa, al servicio Worker. No se guardan artículos en una base de datos de esta aplicación.

## Funciones

- Detección de enlaces de artículos en páginas de número con rutas habituales OJS 3.x, incluidas algunas configuraciones con parámetros.
- Eliminación de enlaces duplicados a galeradas.
- Metadatos HTML Citation y Dublin Core: títulos, autores, año, revista, DOI, páginas, volumen, número, ISSN, idioma, resumen y palabras clave.
- OAI-PMH: prueba Identify y consulta GetRecord con Dublin Core si el repositorio anuncia un identificador de muestra OJS reconocible. Se verifica que el registro corresponda al artículo antes de usarlo. No se cosecha todo el repositorio.
- Variantes de título y resumen con idioma cuando la fuente lo indica. Preferencia configurable por español.
- Selección, edición y validación bibliográfica básica. Los cambios duran durante el análisis actual.

## Límites de la Etapa 2

- No se garantiza compatibilidad con todas las instalaciones: temas personalizados, autenticación, redirecciones no autorizadas y metadatos ausentes pueden impedir la extracción.
- Si el dominio no permite acceso directo, debe autorizarse en el Worker. Los dominios no están preconfigurados.
- Límite de 250 artículos por análisis; si se alcanza, se avisa que el número no se procesó completo.
- No se descarga un RIS todavía. La conversión final y la comprobación de importación Dialnet son etapas posteriores.
- Se verificó la sintaxis JavaScript y se ejecutaron pruebas automatizadas de rutas OJS, validación, autorización, redirecciones y límite de respuesta con un servidor simulado. La prueba integral del navegador y de instalaciones OJS reales permanece pendiente hasta desplegar y configurar el Worker.

## Documentación
- [Instalación](docs/installation.md)
- [Pruebas](docs/testing.md)
- [Formato RIS previsto](docs/ris-format.md)

Licencia MIT. Autor: RIS GENERATE By Alexy.
