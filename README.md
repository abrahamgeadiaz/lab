# Lab

Sitio estático con herramientas y experimentos varios, separado de mi página personal. Se publica con GitHub Pages.

## Secciones

- `cuestionarios/`: cuestionarios de autodetección, una tarjeta por pregunta (botones, texto libre o voz), con su puntaje en grande al final (español / inglés). El estimado combinado aparece cuando hay más de un cuestionario. Todo se calcula en el navegador: las respuestas no se guardan ni se envían. Es una autodetección, no un diagnóstico.

Para agregar una sección: crea una carpeta y agrega su tarjeta en `index.html`.

## Agregar un cuestionario

1. Copia `cuestionarios/data/asrs-v1.1.js` como `cuestionarios/data/<id>.js` y cambia preguntas, opciones (`options`), desde qué opción cuenta cada pregunta (`countsFrom`) y los rangos de resultado (`results`).
2. Agrega `<script src="data/<id>.js"></script>` en `cuestionarios/index.html`, antes de `app.js`.
3. Su peso en el estimado combinado va en `cuestionarios/data/weights.js` (hoy: Parte A 40, infancia 35, Parte B 25).

El estimado combinado no es una escala validada: es un promedio ponderado de cada puntaje llevado a 0-100.

## Créditos

ASRS-v1.1 (Parte A): © Organización Mundial de la Salud; © New York University y President and Fellows of Harvard College. Kessler RC, et al. (2005), Psychological Medicine 35(2):245-256. Uso libre con atribución y sin modificaciones: https://www.hcp.med.harvard.edu/ncs/asrs.php
