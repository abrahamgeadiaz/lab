/*
 * WHO Adult ADHD Self-Report Scale (ASRS-v1.1), Part A screener (6 questions).
 *
 * Wording is reproduced unaltered from the official forms:
 *   - English: ASRS-v1.1 Screener, US English.
 *   - Spanish: "Escala de Autodetección del TDAH del Adulto-V1.1", Spanish for US and Mexico.
 * Source and terms: https://www.hcp.med.harvard.edu/ncs/asrs.php
 * Use is free with attribution; the items, all response options and the
 * scoring must stay unchanged, and the scored (shaded) responses must be shown.
 *
 * Copyright © World Health Organization. Copyright © New York University and
 * President and Fellows of Harvard College. All rights reserved.
 *
 * Data format (shared by every questionnaire in this folder):
 *   options:  answer labels, in order, as the index used by `countsFrom`.
 *   items:    each item counts 1 point when the answer index >= countsFrom.
 *   results:  bands checked from the top; the first whose `min` <= score wins.
 */
window.QUESTIONNAIRES = window.QUESTIONNAIRES || [];
window.QUESTIONNAIRES.push({
  id: 'asrs-v1.1',
  title: {
    es: 'Escala de Autodetección del TDAH del Adulto (ASRS-v1.1), Parte A',
    en: 'Adult ADHD Self-Report Scale (ASRS-v1.1) Screener, Part A'
  },
  shortTitle: { es: 'ASRS Parte A', en: 'ASRS Part A' },
  summary: {
    es: 'Seis preguntas de la Organización Mundial de la Salud para detectar síntomas de TDAH en adultos (mayores de 18 años).',
    en: 'Six questions from the World Health Organization that screen for ADHD symptoms in adults (18 and older).'
  },
  instructions: {
    es: 'Marque la casilla que mejor describe cómo se sintió y comportó en los últimos 6 meses.',
    en: 'Please answer the questions below, rating yourself on each of the criteria shown. As you answer each question, mark the box that best describes how you have felt and conducted yourself over the past 6 months.'
  },
  options: {
    es: ['Nunca', 'Raramente', 'A veces', 'Frecuentemente', 'Muy frecuentemente'],
    en: ['Never', 'Rarely', 'Sometimes', 'Often', 'Very Often']
  },
  items: [
    {
      es: '¿Con qué frecuencia tiene dificultad para acabar con los detalles finales de un proyecto después de haber hecho las partes difíciles?',
      en: 'How often do you have trouble wrapping up the final details of a project, once the challenging parts have been done?',
      countsFrom: 2
    },
    {
      es: '¿Con qué frecuencia tiene dificultad para ordenar las cosas cuando está realizando una tarea que requiere organización?',
      en: 'How often do you have difficulty getting things in order when you have to do a task that requires organization?',
      countsFrom: 2
    },
    {
      es: '¿Con qué frecuencia tiene dificultad para recordar sus citas u obligaciones?',
      en: 'How often do you have problems remembering appointments or obligations?',
      countsFrom: 2
    },
    {
      es: 'Cuando tiene una actividad que requiere que usted piense mucho ¿con qué frecuencia la evita o la deja para después?',
      en: 'When you have a task that requires a lot of thought, how often do you avoid or delay getting started?',
      countsFrom: 3
    },
    {
      es: '¿Con qué frecuencia mueve o agita sus manos o sus pies cuando tiene que permanecer sentado(a) por mucho tiempo?',
      en: 'How often do you fidget or squirm with your hands or feet when you have to sit down for a long time?',
      countsFrom: 3
    },
    {
      es: '¿Con qué frecuencia se siente usted demasiado activo(a) y como que tiene que hacer cosas, como si tuviera un motor?',
      en: 'How often do you feel overly active and compelled to do things, like you were driven by a motor?',
      countsFrom: 3
    }
  ],
  results: [
    {
      min: 4,
      level: 'high',
      es: 'Cuatro (4) marcas o más en la parte sombreada indican que sus síntomas parecen coincidir con los del TDAH del adulto. Vale la pena consultar a un psiquiatra para una evaluación.',
      en: 'Four or more marks in the shaded boxes indicate that your symptoms may be consistent with adult ADHD. It is worth seeing a psychiatrist for an evaluation.'
    },
    {
      min: 0,
      level: 'low',
      es: 'Menos de cuatro marcas en la parte sombreada. El resultado no sugiere TDAH del adulto, pero si los síntomas te afectan en el día a día, coméntalo con un médico.',
      en: 'Fewer than four marks in the shaded boxes. The result does not suggest adult ADHD, but if symptoms affect your daily life, talk to a doctor.'
    }
  ],
  maxScore: 6,
  credit: {
    es: 'Cuestionario: ASRS-v1.1 de la Organización Mundial de la Salud. Kessler RC, et al. (2005), Psychological Medicine 35(2):245-256. © Organización Mundial de la Salud. © New York University y President and Fellows of Harvard College. Todos los derechos reservados.',
    en: 'Questionnaire: World Health Organization ASRS-v1.1. Kessler RC, et al. (2005), Psychological Medicine 35(2):245-256. © World Health Organization. © New York University and President and Fellows of Harvard College. All rights reserved.'
  },
  sourceUrl: 'https://www.hcp.med.harvard.edu/ncs/asrs.php'
});
