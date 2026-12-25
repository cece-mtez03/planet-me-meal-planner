# Planet Me · Meal Planner

Planificador semanal de comidas y cenas, lista de la compra y menús guardados. Adaptado a la marca Planet Me, con temas claro y oscuro.

## Publicación en GitHub Pages

1. Descomprime el ZIP.
2. Crea un repositorio en GitHub o abre el repositorio de Meal Planner.
3. Sube el contenido de la carpeta descomprimida, incluyendo la carpeta fonts y el archivo .nojekyll, directamente a la raíz del repositorio (index.html debe estar en la raíz).
4. En Settings > Pages, selecciona Deploy from a branch, rama main y carpeta / (root). Guarda.
5. Abre la URL que aparece en Pages cuando termine la publicación.

No necesita instalar paquetes, ejecutar una compilación ni configurar claves API.

## Notas

- Los datos se guardan en localStorage del navegador; no se sincronizan entre dispositivos ni entre diferentes dominios.
- El modo oscuro es el predeterminado; la preferencia de usuario se guarda localmente.
- La fuente Nunito y la fuente manuscrita Caveat están incluidas localmente con sus licencias.
- La lectura OCR de fotos y PDF requiere conexión para cargar las bibliotecas externas; revisa el resultado antes de guardar. La importación de texto funciona sin estas bibliotecas.
- Las sugerencias de recetas por IA no están habilitadas en la versión estática.
