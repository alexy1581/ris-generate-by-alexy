# RIS GENERATE By Alexy

Aplicación web gratuita y de código abierto cuyo objetivo es generar un único archivo RIS a partir de los artículos de un volumen publicado en una revista que utiliza Open Journal Systems (OJS).

## Estado del proyecto

**Etapa 1 completada: estructura inicial e interfaz.**

Esta entrega incluye la página de presentación, el formulario de URL, una respuesta visual de demostración y una estructura preparada para incorporar el extractor OJS y el generador RIS en etapas posteriores.

La extracción de metadatos y la exportación RIS todavía no están implementadas en esta etapa.

## Características previstas

- Compatibilidad objetivo con distintas versiones de OJS 3.x.
- Procesamiento de un volumen completo en un único archivo RIS.
- Vista previa de artículos.
- Edición manual de metadatos.
- Validación de registros.
- Tratamiento de metadatos multilingües.
- Uso gratuito, sin cuenta y sin almacenamiento propio de datos bibliográficos.

## Estructura

```text
ris-generate-by-alexy/
├── index.html
├── README.md
├── LICENSE
├── .nojekyll
├── assets/
│   ├── css/styles.css
│   ├── js/app.js
│   └── img/logo.svg
├── worker/
│   ├── index.js
│   └── wrangler.toml
└── docs/
    ├── installation.md
    └── ris-format.md
```

## Ejecutar localmente

1. Descarga o clona este repositorio.
2. Abre `index.html` en un navegador moderno.
3. Para probarlo mediante un servidor local, puedes usar la extensión Live Server de Visual Studio Code.

No se necesita instalar dependencias para esta etapa.

## Publicar con GitHub Pages

1. Crea un repositorio público llamado `ris-generate-by-alexy`.
2. Sube el contenido de esta carpeta a la raíz del repositorio.
3. En GitHub, abre **Settings → Pages**.
4. En **Build and deployment**, selecciona **Deploy from a branch**.
5. Selecciona la rama `main` y la carpeta `/ (root)`.
6. Guarda los cambios y espera a que GitHub publique el sitio.

La URL tendrá esta forma:

`https://TU-USUARIO.github.io/ris-generate-by-alexy/`

## Arquitectura prevista

GitHub Pages sirve la interfaz estática. Para consultar servidores OJS desde el navegador puede ser necesario un intermediario HTTP debido a las políticas CORS. La carpeta `worker/` reserva el espacio para ese componente, que se implementará y configurará en una etapa posterior.

## Alcance y compatibilidad

La compatibilidad con todas las versiones OJS no se puede garantizar únicamente por la URL: depende de la versión, configuración del sitio, disponibilidad de OAI-PMH, metadatos expuestos y restricciones del servidor. La etapa de extracción deberá detectar las capacidades disponibles y mostrar errores comprensibles.

## Licencia

Este proyecto se distribuye bajo licencia MIT. Consulta el archivo `LICENSE`.

## Autor

RIS GENERATE By Alexy.
