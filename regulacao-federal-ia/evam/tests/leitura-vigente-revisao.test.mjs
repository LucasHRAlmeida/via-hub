import test from 'node:test';
import assert from 'node:assert/strict';
import { getSchema } from '../schemas.js';
import { extractNarrative } from '../parser.js';

// Casos levantados na revisão do PR #174 (leitura vigente x leitura anterior).
const coronary = getSchema('acute-coronary-syndrome.cardiology.v1');
const sepsis = getSchema('sepsis-biliary.emergency-gastro.v1');

test('lista vigente que começa por Temp propaga o marcador às leituras seguintes', () => {
  const text = 'PA 180/110. Sinais vitais atuais: Temp 39,8, PA 80/50.';
  assert.equal(extractNarrative(text, coronary).sbp.value, 80);
  assert.equal(extractNarrative(text, coronary).dbp.value, 50);
});

test('cabeçalho vigente não cobre leitura anterior na mesma frase', () => {
  const semicolon = 'Atual: PA 80/50; na admissão PA 180/110.';
  assert.equal(extractNarrative(semicolon, coronary).sbp.value, 80);
  assert.equal(extractNarrative(semicolon, coronary).dbp.value, 50);
  assert.equal(extractNarrative('Atual: PA 80/50, na admissão PA 180/110.', coronary).sbp.value, 80);
  assert.equal(extractNarrative('Atual: FC 140; basal FC 88.', coronary).heartRate.value, 140);
});

test('vírgula decimal e lista vigente não viram cabeçalho anterior', () => {
  assert.equal(extractNarrative('Sinais vitais atuais: PA 80/50; FC 140.', coronary).heartRate.value, 140);
  assert.equal(extractNarrative('Lactato 1,2 na admissão. Lactato atual 6,4.', sepsis).lactate.value, 6.4);
});

test('troponina atual leva observedAt e não herda o tempo de reconhecimento', () => {
  const text = 'Síndrome coronariana reconhecida há 20 horas. Troponina normal na admissão. Troponina atualmente 450 ng/L.';
  const fields = extractNarrative(text, coronary);
  assert.match(fields.troponin.value, /450/);
  assert.equal(fields.troponin.freshness, 'fresh');
  const unmarked = extractNarrative('Síndrome coronariana reconhecida há 20 horas. Troponina 450 ng/L.', coronary);
  assert.equal(unmarked.troponin.freshness, 'expired');
});

test('marcador vigente seguido de cópula ("atualmente é", "neste momento é") preserva a troponina atual', () => {
  for (const tail of ['atualmente é 450 ng/L', 'neste momento é 450 ng/L', 'atualmente está em 450 ng/L']) {
    const text = `Síndrome coronariana reconhecida há 20 horas. Troponina normal na admissão. Troponina ${tail}.`;
    const fields = extractNarrative(text, coronary);
    assert.equal(fields.troponin.value, 'Troponina 450 ng/L', tail);
    assert.equal(fields.troponin.freshness, 'fresh', tail);
  }
});
