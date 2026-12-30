/*
 * Weights for the combined estimate (0-100). Change the numbers here.
 * Each test's score is first scaled to 0-100 (score / maxScore * 100), then
 * the weighted average is taken over the tests that are on the page; the
 * weights of tests not on the page are left out and the rest re-scaled.
 *
 * This estimate is NOT validated. It is only a summary for the person taking it.
 */
window.COMBINED_WEIGHTS = [
  { id: 'asrs-v1.1', weight: 40, name: { es: 'ASRS-v1.1 Parte A', en: 'ASRS-v1.1 Part A' } },
  { id: 'childhood', weight: 35, name: { es: 'Síntomas en la infancia', en: 'Childhood symptoms' } },
  { id: 'asrs-v1.1-b', weight: 25, name: { es: 'ASRS-v1.1 Parte B', en: 'ASRS-v1.1 Part B' } }
];
