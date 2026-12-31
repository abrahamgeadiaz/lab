# Lab

Sitio estático con herramientas y experimentos varios, separado de mi página personal. Se publica con GitHub Pages.

## Secciones

- `cuestionarios/`: cuestionarios de autodetección, una tarjeta por pregunta (botones, texto libre o voz), con su puntaje en grande al final (español / inglés). El estimado combinado aparece cuando hay más de un cuestionario. Todo se calcula en el navegador: las respuestas no se guardan ni se envían. Es una autodetección, no un diagnóstico.

- `agents/`: tablero de mis agentes de Claude Code. Muestra en qué etapa va cada corrida (diseño, construcción, revisión, pruebas, listo) leyendo `agents/status.json`, y se actualiza solo cada minuto (español / inglés). El archivo es público: notas cortas y sin datos privados.

- `links/`: los links de cada app (producción, staging, repo, agentes) en un solo lugar (español / inglés). Para agregar una app, agrega una entrada en `APPS` dentro de `links/app.js`. La página es pública: solo links que ya son públicos o que piden mi cuenta, marcados con candado.

Para agregar una sección: crea una carpeta y agrega su tarjeta en `index.html`.

## Agregar un cuestionario

1. Copia `cuestionarios/data/asrs-v1.1.js` como `cuestionarios/data/<id>.js` y cambia preguntas, opciones (`options`), desde qué opción cuenta cada pregunta (`countsFrom`) y los rangos de resultado (`results`).
2. Agrega `<script src="data/<id>.js"></script>` en `cuestionarios/index.html`, antes de `app.js`.
3. Su peso en el estimado combinado va en `cuestionarios/data/weights.js` (hoy: Parte A 40, infancia 35, Parte B 25).

El estimado combinado no es una escala validada: es un promedio ponderado de cada puntaje llevado a 0-100.

## Actualizar el estatus de un agente

```
python3 agents/set_status.py --id kidezy-redesign --app Kidezy --goal "Rediseño visual" \
  --agent design-builder --stage build --result running --note "Aplicando cambios del revisor"
git add agents/status.json && git commit -m "status: kidezy-redesign build" && git push
```

Etapas: `design`, `build`, `review`, `test`, `done`. Resultados: `running`, `waiting`, `PASS`, `FAIL`. Guarda las 20 corridas más recientes. GitHub Pages puede tardar uno o dos minutos en mostrar el cambio.

## Créditos

ASRS-v1.1 (Parte A): © Organización Mundial de la Salud; © New York University y President and Fellows of Harvard College. Kessler RC, et al. (2005), Psychological Medicine 35(2):245-256. Uso libre con atribución y sin modificaciones: https://www.hcp.med.harvard.edu/ncs/asrs.php
