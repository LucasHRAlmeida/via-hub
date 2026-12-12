import test from "node:test";
import assert from "node:assert/strict";
import { SCHEMA_TEMPLATES, getSchema, PROVENANCE_ENTRY_SCHEMA } from "../schemas.js";
import {
  redactDirectIdentifiers,
  extractNarrative,
  buildEnvelope,
  buildJsonSchema,
  formatRegulatoryText,
  stampRecorded,
} from "../parser.js";

test("redige padrões diretos sem alterar conteúdo clínico adjacente", () => {
  const input = "CPF 123.456.789-10; telefone (11) 99876-5432; lactato 4,1 mmol/L";
  const output = redactDirectIdentifiers(input);
  assert.match(output, /CPF REDIGIDO/);
  assert.match(output, /TELEFONE REDIGIDO/);
  assert.match(output, /lactato 4,1/);
  assert.doesNotMatch(output, /99876/);
});

test("faixa de volume ou horário não é redigida como telefone", () => {
  const preserved = [
    "Expansão com 1000-2000 mL de cristaloide. Lactato 4,1 mmol/L.",
    "Diurese 1000-1500 mL/24h. Creatinina 2,1 mg/dL.",
    "Plantão 0800-1600. FC 110 bpm.",
    "Coorte 2019-2024. NIHSS 16.",
    "Plaquetas 150000. INR 1,4.",
  ];
  for (const input of preserved) {
    assert.equal(redactDirectIdentifiers(input), input);
  }

  const phones = [
    "contato +55 35 98441-0983",
    "celular 11 99876-5432",
    "fone 99876-5432",
    "ligar (11) 3333-4444",
    "+55 11 3333-4444",
  ];
  for (const input of phones) {
    const output = redactDirectIdentifiers(input);
    assert.match(output, /TELEFONE REDIGIDO/, input);
    assert.doesNotMatch(output, /\d/, input);
  }
});

test("SpO2 não grava fluxo de oxigênio como saturação", () => {
  const schema = getSchema("acute-respiratory-failure.critical-care.v1");
  assert.equal(extractNarrative("SpO2 93% em cateter nasal 3 L/min.", schema).spo2.value, 93);
  assert.equal(extractNarrative("Saturação de O2 88% em máscara com reservatório 10 L/min.", schema).spo2.value, 88);
  assert.equal(extractNarrative("Saturação de O2 3 L/min.", schema).spo2.value, "");
  assert.equal(extractNarrative("Saturação de O2 10 L/min. SpO2 96%.", schema).spo2.value, 96);
  assert.equal(extractNarrative("Saturação de O2 15 L/min.", schema).spo2.value, "");
  assert.equal(extractNarrative("Saturação de O2: 2 litros/min. SpO2 96%.", schema).spo2.value, 96);
  assert.equal(extractNarrative("Sat 97%.", schema).spo2.value, 97);
});

test("pO2 e PaO₂ não gravam a PaO2 da admissão", () => {
  const schema = getSchema("acute-respiratory-failure.critical-care.v1");
  const marked = extractNarrative(
    "PaO2 90 mmHg na admissão. Agora pO2 52 mmHg em FiO2 100%.",
    schema,
  );
  assert.equal(marked.pao2.value, 52);
  assert.equal(marked.fio2.value, 100);

  const unmarked = extractNarrative("PaO2 90 mmHg na admissão. pO2 52 mmHg.", schema);
  assert.equal(unmarked.pao2.value, 52);

  assert.equal(extractNarrative("PO2 48 mmHg.", schema).pao2.value, 48);
  assert.equal(extractNarrative("PaO₂ 61 mmHg.", schema).pao2.value, 61);
  assert.equal(extractNarrative("pO₂ 55 mmHg.", schema).pao2.value, 55);
  assert.equal(extractNarrative("PaO2 52 mmHg.", schema).pao2.value, 52);
  assert.equal(
    extractNarrative("PaCO2 55 mmHg. pCO2 50 mmHg. PaO2 60 mmHg.", schema).pao2.value,
    60,
  );
  assert.equal(extractNarrative("SpO2 93%. PaCO2 45 mmHg.", schema).pao2.value, "");
});

test("troponina seriada e negada não grava a primeira leitura invertida", () => {
  const schema = getSchema("acute-coronary-syndrome.cardiology.v1");
  const serial = extractNarrative(
    "Homem, 62 anos. Troponina negativa na admissão. Troponina de 3 horas: 420 ng/L.",
    schema,
  );
  assert.match(serial.troponin.value, /420/);
  assert.doesNotMatch(serial.troponin.value, /negativa/i);

  const rising = extractNarrative("Troponina 18 ng/L. Controle troponina 350 ng/L.", schema);
  assert.match(rising.troponin.value, /350/);
  assert.doesNotMatch(rising.troponin.value, /\b18\b/);

  const second = extractNarrative("1ª troponina negativa, 2ª troponina positiva.", schema);
  assert.match(second.troponin.value, /positiva/i);
  assert.doesNotMatch(second.troponin.value, /negativa/i);

  const negated = extractNarrative("Sem troponina elevada.", schema);
  assert.match(negated.troponin.value, /\bsem\b/i);
  assert.doesNotMatch(negated.troponin.value, /^troponina elevada$/i);

  assert.match(extractNarrative("Troponina não elevada.", schema).troponin.value, /não elevada/i);
  assert.match(extractNarrative("Troponina elevada.", schema).troponin.value, /elevada/i);
  assert.match(extractNarrative("Trop positiva.", schema).troponin.value, /positiva/i);
  assert.match(extractNarrative("Troponina: negativa.", schema).troponin.value, /negativa/i);

  // Decimal com ponto e valor ligado só à menção (não herda BNP/CK-MB).
  assert.match(extractNarrative("Troponina 0.35 ng/mL.", schema).troponin.value, /0\.35/);
  assert.match(extractNarrative("Troponina negativa, BNP 420 ng/L.", schema).troponin.value, /negativa/i);
  assert.doesNotMatch(extractNarrative("Troponina negativa, BNP 420 ng/L.", schema).troponin.value, /420/);
  assert.match(extractNarrative("Troponina normal, CK-MB 35 ng/L.", schema).troponin.value, /normal/i);
  assert.doesNotMatch(extractNarrative("Troponina normal, CK-MB 35 ng/L.", schema).troponin.value, /35/);

  // Qualificador do ensaio ou vírgula antes do valor não pode apagar o resultado
  // nem herdar o ng/L de outro analito na mesma oração.
  assert.match(extractNarrative("Troponina I: 2450 ng/L.", schema).troponin.value, /2450/);
  assert.match(extractNarrative("Troponina T 0,08 ng/mL.", schema).troponin.value, /0,08/);
  assert.match(extractNarrative("Troponina (I): 2450 ng/L.", schema).troponin.value, /2450/);
  assert.match(extractNarrative("Trop I 350 ng/L.", schema).troponin.value, /350/);
  assert.match(extractNarrative("Troponina ultrassensível: 18 ng/L.", schema).troponin.value, /18/);
  assert.match(extractNarrative("Troponina de alta sensibilidade: 22 ng/L.", schema).troponin.value, /22/);
  assert.match(extractNarrative("Troponina, 2450 ng/L.", schema).troponin.value, /2450/);
  assert.match(extractNarrative("Troponina I negativa.", schema).troponin.value, /negativa/i);

  const assayWithBnp = extractNarrative("Troponina I: 2450 ng/L, BNP 800 ng/L.", schema);
  assert.match(assayWithBnp.troponin.value, /2450/);
  assert.doesNotMatch(assayWithBnp.troponin.value, /800/);

  const serialAssay = extractNarrative("1ª troponina I: 18 ng/L. 2ª troponina I: 350 ng/L.", schema);
  assert.match(serialAssay.troponin.value, /350/);
  assert.doesNotMatch(serialAssay.troponin.value, /\b18\b/);
});

test("hemorragia negada depois do achado não entra como presente", () => {
  const schema = getSchema("polytrauma.trauma-surgery.v1");
  const absent = [
    "Sangramento ativo negado.",
    "Sangramento ativo, negado pelo paciente.",
    "Nega sangramento ativo.",
    "Negou sangramento importante.",
    "Nega-se choque hemorrágico.",
    "Choque hemorrágico negado.",
  ];
  for (const text of absent) {
    assert.match(extractNarrative(text, schema).hemorrhage.value, /^Não — /i, text);
  }

  assert.match(
    extractNarrative("Sangramento ativo em pelve.", schema).hemorrhage.value,
    /^Sim — /i,
  );
  assert.match(
    extractNarrative("Choque hemorrágico.", schema).hemorrhage.value,
    /^Sim — /i,
  );
  assert.match(
    extractNarrative("Nega sangramento ativo na cena. Sangramento ativo em pelve na admissão.", schema).hemorrhage.value,
    /^Sim — /i,
  );
  assert.match(
    extractNarrative("Sangramento não controlado.", schema).hemorrhage.value,
    /^Sim — /i,
  );
});

test("intervalo de evolução não entra como idade", () => {
  const schema = getSchema("sepsis-biliary.emergency-gastro.v1");
  const ranged = extractNarrative(
    "Paciente com 2 a 3 dias de dor em hipocôndrio direito. Mulher, 81 anos. PA 80/45.",
    schema,
  );
  assert.equal(ranged.age.value, 81);
  assert.equal(ranged.sex.value.toLowerCase(), "mulher");

  assert.equal(
    extractNarrative("Paciente, 3 a 4 horas de sintomas. Homem, 54 anos.", schema).age.value,
    54,
  );
  assert.equal(extractNarrative("Paciente com 2 a 3 dias de evolução.", schema).age.value, "");

  assert.equal(extractNarrative("Paciente 81 a.", schema).age.value, 81);
  assert.equal(extractNarrative("Paciente com 81 a, PA 80/45.", schema).age.value, 81);
  assert.equal(extractNarrative("Idade: 81 a.", schema).age.value, 81);
  assert.equal(extractNarrative("Homem, 62 a. PA 90/60.", schema).age.value, 62);
});

test("extrai variáveis básicas do caso-âncora sintético", () => {
  const schema = getSchema("sepsis-biliary.emergency-gastro.v1");
  const text = "Mulher, 81 anos. PA 80/45, PAM 58, FC 118, SpO2 93%. Lactato 4,1 mmol/L; bilirrubina total 12,9 mg/dL. Noradrenalina 0,12 mcg/kg/min.";
  const fields = extractNarrative(text, schema);
  assert.equal(fields.age.value, 81);
  assert.equal(fields.sex.value.toLowerCase(), "mulher");
  assert.equal(fields.map.value, 58);
  assert.equal(fields.lactate.value, 4.1);
  assert.equal(fields.bilirubin.value, 12.9);
  assert.match(fields.vasopressor.value.toLowerCase(), /noradrenalina/);
});

test("menção negativa de exame não oculta a imagem feita", () => {
  const stroke = getSchema("acute-ischemic-stroke.neurology.v1");
  const biliary = getSchema("sepsis-biliary.emergency-gastro.v1");

  const mri = extractNarrative(
    "Sem TC prévia.\nRM de crânio com oclusão de M1 e mismatch.",
    stroke,
  );
  assert.match(mri.imaging.value, /oclusão de M1/i);
  assert.doesNotMatch(mri.imaging.value, /TC prévia/i);
  const mriEnvelope = buildEnvelope({
    sourceText: "Sem TC prévia.\nRM de crânio com oclusão de M1 e mismatch.",
    schema: stroke,
    fields: mri,
  });
  assert.equal(mriEnvelope.missingCritical.includes("imaging"), false);

  const absentCt = extractNarrative("Não há TC.\nRM de crânio com isquemia em ACM.", stroke);
  assert.match(absentCt.imaging.value, /isquemia em ACM/i);
  assert.doesNotMatch(absentCt.imaging.value, /\bTC\b/);

  const notPerformed = extractNarrative(
    "Não realizou TC na origem.\nRM de crânio com oclusão de M1.",
    stroke,
  );
  assert.match(notPerformed.imaging.value, /oclusão de M1/i);
  assert.doesNotMatch(notPerformed.imaging.value, /origem/i);

  const notDoneSentence = extractNarrative(
    "Não foi feita TC.\nUSG com cálculo em colédoco.",
    biliary,
  );
  assert.match(notDoneSentence.imaging.value, /cálculo em colédoco/i);

  const unavailable = extractNarrative(
    "RM não disponível.\nTC de crânio: hematoma subdural.",
    stroke,
  );
  assert.match(unavailable.imaging.value, /hematoma subdural/i);
  assert.doesNotMatch(unavailable.imaging.value, /não disponível/i);

  const notDone = extractNarrative(
    "TC não realizada.\nUltrassom de abdome com líquido livre e colédoco de 14 mm.",
    biliary,
  );
  assert.match(notDone.imaging.value, /colédoco de 14 mm/i);
  assert.doesNotMatch(notDone.imaging.value, /não realizada/i);

  const headed = extractNarrative(
    "TC: não realizada.\nUltrassom de abdome com líquido livre.",
    biliary,
  );
  assert.match(headed.imaging.value, /líquido livre/i);

  const sameLine = extractNarrative("Sem TC. Ultrassom com cálculo em colédoco.", biliary);
  assert.match(sameLine.imaging.value, /cálculo em colédoco/i);
  assert.doesNotMatch(sameLine.imaging.value, /^TC\b/);

  assert.equal(extractNarrative("Sem TC prévia.", stroke).imaging.value, "");
  assert.equal(extractNarrative("TC não realizada.", biliary).imaging.value, "");

  assert.match(extractNarrative("TC de crânio sem hemorragia.", stroke).imaging.value, /sem hemorragia/i);
  assert.match(extractNarrative("TC sem contraste, sem hemorragia.", stroke).imaging.value, /sem contraste/i);
  assert.match(extractNarrative("sem contraste. TC de crânio sem hemorragia.", stroke).imaging.value, /sem hemorragia/i);
  assert.match(extractNarrative("TC evidencia dilatação biliar.", biliary).imaging.value, /dilatação biliar/i);
  assert.match(extractNarrative("AngioTC sugere oclusão de M1.", stroke).imaging.value, /oclusão de M1/i);
  assert.match(extractNarrative("Angiografia coronariana com oclusão de DA.", getSchema("acute-coronary-syndrome.cardiology.v1")).imaging.value, /oclusão de DA/i);
  assert.match(extractNarrative("ColangioRM com cálculo em colédoco.", biliary).imaging.value, /cálculo em colédoco/i);
  assert.match(extractNarrative("USG com cálculo em colédoco.", biliary).imaging.value, /cálculo em colédoco/i);
  assert.match(extractNarrative("Tomografia de abdome com líquido livre.", biliary).imaging.value, /líquido livre/i);
});

test("envelope declara abstention sem fabricar completude", () => {
  const schema = getSchema("acute-ischemic-stroke.neurology.v1");
  const fields = extractNarrative("Paciente 70 anos, NIHSS 16.", schema);
  const envelope = buildEnvelope({ sourceText: "Paciente 70 anos, NIHSS 16.", schema, fields });
  assert.equal(envelope.status, "INCOMPLETE_REQUIRES_HUMAN_REVIEW");
  assert.ok(envelope.missingCritical.includes("lastKnownWell"));
  assert.equal(envelope.governance.decisionSupportProvided, false);
});

test("proveniência por campo inclui recorded ISO-8601", () => {
  const schema = getSchema("sepsis-biliary.emergency-gastro.v1");
  const fields = extractNarrative("Mulher, 81 anos. PAM 58. Lactato 4,1.", schema);
  assert.match(fields.age.recorded, /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(fields.age.recorded, stampRecorded(new Date(fields.age.recorded)));

  const envelope = buildEnvelope({ sourceText: "", schema, fields });
  for (const key of schema.fields) {
    const entry = envelope.provenance[key];
    assert.equal(typeof entry.recorded, "string", `${key} deve ter recorded`);
    assert.match(entry.recorded, /^\d{4}-\d{2}-\d{2}T/, `${key} recorded deve ser ISO-8601`);
    assert.ok(entry.origin);
    assert.ok(entry.confidence);
  }
  assert.equal(envelope.provenance.age.origin, "extração automática");
  assert.ok(Date.parse(envelope.provenance.age.recorded));
});

test("revisão humana atualiza recorded na proveniência", () => {
  const schema = getSchema("sepsis-biliary.emergency-gastro.v1");
  const fields = extractNarrative("Mulher, 81 anos. PAM 58.", schema);
  const extractedAt = fields.map.recorded;
  fields.map = {
    ...fields.map,
    value: 62,
    origin: "revisão humana",
    confidence: "validado/editado manualmente",
    recorded: "2026-11-05T04:00:00.000Z",
  };
  const envelope = buildEnvelope({ sourceText: "", schema, fields });
  assert.equal(envelope.provenance.map.recorded, "2026-11-05T04:00:00.000Z");
  assert.notEqual(envelope.provenance.map.recorded, extractedAt);
  assert.equal(envelope.provenance.map.origin, "revisão humana");
});

test("cada template produz JSON Schema versionado e fechado", () => {
  for (const schema of SCHEMA_TEMPLATES) {
    const jsonSchema = buildJsonSchema(schema);
    assert.equal(jsonSchema.$schema, "https://json-schema.org/draft/2020-12/schema");
    assert.equal(jsonSchema.additionalProperties, false);
    assert.equal(jsonSchema["x-evam"].templateId, schema.id);
    assert.deepEqual(jsonSchema.required, schema.required);
    assert.deepEqual(jsonSchema["x-provenance"].properties[schema.fields[0]], PROVENANCE_ENTRY_SCHEMA);
    assert.deepEqual(jsonSchema["x-provenance"].properties[schema.required[0]].required, ["origin", "confidence", "recorded"]);
    for (const key of schema.required) assert.ok(jsonSchema.properties[key], `${schema.id}: campo requerido ${key} deve existir`);
    for (const key of schema.fields) assert.ok(jsonSchema["x-provenance"].properties[key], `${schema.id}: x-provenance.${key} deve existir`);
  }
});

test("leitura marcada como atual não cede o campo ao valor anterior", () => {
  const sepsis = getSchema("sepsis-biliary.emergency-gastro.v1");
  const coronary = getSchema("acute-coronary-syndrome.cardiology.v1");
  const respiratory = getSchema("acute-respiratory-failure.critical-care.v1");
  const trauma = getSchema("polytrauma.trauma-surgery.v1");
  const stroke = getSchema("acute-ischemic-stroke.neurology.v1");

  const shock = extractNarrative("PA 180/110 na admissão. PA atual 80/50.", coronary);
  assert.equal(shock.sbp.value, 80);
  assert.equal(shock.dbp.value, 50);

  const now = extractNarrative("PA 180/110 na admissão. Agora PA 80/50.", coronary);
  assert.equal(now.sbp.value, 80);
  assert.equal(now.dbp.value, 50);

  assert.equal(extractNarrative("PA atual: 80/50 mmHg.", coronary).sbp.value, 80);
  assert.equal(extractNarrative("PA 92/58 mmHg.", coronary).sbp.value, 92);
  assert.equal(extractNarrative("PA 92/58 mmHg.", coronary).dbp.value, 58);
  assert.equal(extractNarrative("PA 80/50 na admissão.", coronary).sbp.value, 80);
  assert.equal(extractNarrative("PA 80/50. PA 120/70 após volume.", coronary).sbp.value, 80);

  assert.equal(extractNarrative("FC 140 na entrada. FC atual 88 bpm.", coronary).heartRate.value, 88);
  assert.equal(extractNarrative("FC 118 bpm.", coronary).heartRate.value, 118);
  assert.equal(extractNarrative("PAM 90 na entrada. PAM atual 48.", sepsis).map.value, 48);
  assert.equal(extractNarrative("PAM 58 mmHg.", sepsis).map.value, 58);
  assert.equal(extractNarrative("FR 16 basal. FR atual 36 irpm.", respiratory).respiratoryRate.value, 36);
  assert.equal(extractNarrative("Tax 36,2 na triagem. Tax atual 39,8.", sepsis).temperature.value, 39.8);
  assert.equal(extractNarrative("Glasgow 14 na entrada. Agora Glasgow 8.", trauma).gcs.value, 8);
  assert.equal(extractNarrative("Glasgow 14.", trauma).gcs.value, 14);
  assert.equal(extractNarrative("SpO2 97% na triagem. SpO2 atual 82%.", respiratory).spo2.value, 82);
  assert.equal(extractNarrative("SpO2 93% em cateter nasal 3 L/min.", respiratory).spo2.value, 93);
  assert.equal(extractNarrative("FiO2 40% na chegada. FiO2 atual 100%. PaO2 55.", respiratory).fio2.value, 100);
  assert.equal(extractNarrative("FiO2 40% na chegada. FiO2 atual 100%. PaO2 55.", respiratory).pao2.value, 55);
  assert.equal(extractNarrative("Lactato 1,2 na admissão. Lactato atual 6,4 mmol/L.", sepsis).lactate.value, 6.4);
  assert.equal(extractNarrative("Lactato 4,1 mmol/L. Lac 1,2 na admissão.", sepsis).lactate.value, 4.1);
  assert.equal(extractNarrative("Lactato 4,1 mmol/L.", sepsis).lactate.value, 4.1);
  assert.equal(extractNarrative("INR 1,1 basal. INR atual 3,8.", trauma).inr.value, 3.8);
  assert.equal(extractNarrative("INR 1,4.", trauma).inr.value, 1.4);
  assert.equal(extractNarrative("NIHSS 4 na admissão. NIHSS atual 18.", stroke).nihss.value, 18);
  assert.equal(extractNarrative("NIHSS 16.", stroke).nihss.value, 16);
  assert.equal(extractNarrative("Plaquetas 180000 na admissão. Plaquetas atuais 42000.", sepsis).platelets.value, 42000);
});

test("angiotensina não oculta a tomografia nem a angioTC", () => {
  const stroke = getSchema("acute-ischemic-stroke.neurology.v1");
  const separated = extractNarrative(
    "Mulher, 67 anos. Hipertensa em uso de bloqueador do receptor da angiotensina.\nTC de crânio sem hemorragia; angioTC sugere oclusão de grande vaso.",
    stroke,
  );
  assert.match(separated.imaging.value, /oclusão de grande vaso/i);
  assert.doesNotMatch(separated.imaging.value, /angiotensina/i);

  const sameLine = extractNarrative(
    "Sistema renina-angiotensina bloqueado. TC de crânio sem hemorragia.",
    stroke,
  );
  assert.match(sameLine.imaging.value, /sem hemorragia/i);
  assert.doesNotMatch(sameLine.imaging.value, /angiotensina/i);

  const angioOnly = extractNarrative("AngioTC sugere oclusão de M1.", stroke);
  assert.match(angioOnly.imaging.value, /oclusão de M1/i);

  const angiografia = extractNarrative("Angiografia coronariana com oclusão de DA.", getSchema("acute-coronary-syndrome.cardiology.v1"));
  assert.match(angiografia.imaging.value, /oclusão de DA/i);

  const sepsis = getSchema("sepsis-biliary.emergency-gastro.v1");
  assert.match(extractNarrative("TC evidencia dilatação biliar.", sepsis).imaging.value, /dilatação biliar/i);
  assert.match(extractNarrative("ColangioRM com cálculo em colédoco.", sepsis).imaging.value, /cálculo em colédoco/i);
});

test("ultrassonografia e falso angio ou colangio não ocultam o exame", () => {
  const sepsis = getSchema("sepsis-biliary.emergency-gastro.v1");
  const stroke = getSchema("acute-ischemic-stroke.neurology.v1");
  const acs = getSchema("acute-coronary-syndrome.cardiology.v1");

  const ultrasound = extractNarrative(
    "Ultrassonografia de abdome: vesícula com parede espessada e dilatação de via biliar.\nTC de crânio sem alterações agudas.",
    sepsis,
  );
  assert.match(ultrasound.imaging.value, /^Ultrassonografia de abdome: vesícula com parede espessada/i);
  assert.doesNotMatch(ultrasound.imaging.value, /TC de crânio/);

  const adjective = extractNarrative(
    "Avaliação ultrassonográfica de abdome com dilatação biliar.\nTC de crânio normal.",
    sepsis,
  );
  assert.match(adjective.imaging.value, /ultrassonográfica de abdome com dilatação biliar/i);
  assert.doesNotMatch(adjective.imaging.value, /TC de crânio/);

  const notDone = extractNarrative(
    "Ultrassonografia não realizada.\nTC de abdome com coleção.",
    sepsis,
  );
  assert.match(notDone.imaging.value, /TC de abdome com coleção/i);
  assert.doesNotMatch(notDone.imaging.value, /não realizada/i);

  const angioedema = extractNarrative(
    "Angioedema de face após IECA.\nTC de pescoço com via aérea pérvia.",
    stroke,
  );
  assert.match(angioedema.imaging.value, /^TC de pescoço com via aérea pérvia/i);
  assert.doesNotMatch(angioedema.imaging.value, /Angioedema/);

  const angiodisplasia = extractNarrative(
    "Angiodisplasia de cólon.\nTC de abdome com pneumoperitônio.",
    sepsis,
  );
  assert.match(angiodisplasia.imaging.value, /pneumoperitônio/i);
  assert.doesNotMatch(angiodisplasia.imaging.value, /Angiodisplasia/);

  const angioma = extractNarrative(
    "Angioma hepático estável.\nTC de abdome com dilatação de vias biliares.",
    sepsis,
  );
  assert.match(angioma.imaging.value, /dilatação de vias biliares/i);
  assert.doesNotMatch(angioma.imaging.value, /Angioma/);

  const carcinoma = extractNarrative(
    "Colangiocarcinoma irressecável.\nTC de abdome com dilatação de vias biliares.",
    sepsis,
  );
  assert.match(carcinoma.imaging.value, /^TC de abdome com dilatação/i);
  assert.doesNotMatch(carcinoma.imaging.value, /Colangiocarcinoma/);

  assert.match(extractNarrative("Angio de coronárias: oclusão de DA.", acs).imaging.value, /oclusão de DA/i);
  assert.match(extractNarrative("Angiotomografia de coronárias sem obstrução.", acs).imaging.value, /sem obstrução/i);
  assert.match(extractNarrative("AngioRM de crânio: aneurisma.", acs).imaging.value, /aneurisma/i);
  assert.match(extractNarrative("Colangiografia com falha de enchimento.", sepsis).imaging.value, /falha de enchimento/i);
  assert.match(extractNarrative("Colangiopancreatografia com cálculo em colédoco.", sepsis).imaging.value, /cálculo em colédoco/i);
});

test("ECGL e ECGLA não ocultam o eletrocardiograma", () => {
  const schema = getSchema("acute-coronary-syndrome.cardiology.v1");
  const separated = extractNarrative(
    "Homem, 62 anos. ECGLA 14.\nECG: supradesnivelamento de ST em parede anterior. Troponina 450 ng/L.",
    schema,
  );
  assert.equal(separated.gcs.value, 14);
  assert.match(separated.ecg.value, /supradesnivelamento de ST/i);
  assert.doesNotMatch(separated.ecg.value, /ECGLA/i);
  assert.match(separated.troponin.value, /450/);

  const ecgl = extractNarrative(
    "ECGL 15.\nEletrocardiograma: ritmo sinusal, sem supradesnivelamento.",
    schema,
  );
  assert.match(ecgl.ecg.value, /ritmo sinusal/i);
  assert.doesNotMatch(ecgl.ecg.value, /ECGL\b/);

  const sameLine = extractNarrative("ECGLA 14. ECG: supradesnivelamento de ST em V2-V4.", schema);
  assert.equal(sameLine.gcs.value, 14);
  assert.match(sameLine.ecg.value, /supradesnivelamento de ST/i);

  const plain = extractNarrative("ECG: supradesnivelamento de ST em parede anterior.", schema);
  assert.match(plain.ecg.value, /supradesnivelamento de ST/i);

  const plural = extractNarrative("ECGs seriados com supradesnivelamento anterior.", schema);
  assert.match(plural.ecg.value, /supradesnivelamento anterior/i);
});

test("resumo formatado explicita campos críticos e governança", () => {
  const schema = SCHEMA_TEMPLATES[0];
  const fields = extractNarrative("Mulher, 81 anos. PAM 58. Lactato 4,1.", schema);
  const envelope = buildEnvelope({ sourceText: "", schema, fields });
  const text = formatRegulatoryText(envelope);
  assert.match(text, /CAMPOS CRÍTICOS AUSENTES/);
  assert.match(text, /validação humana obrigatória/i);
  assert.match(text, /Lactato: 4.1 mmol\/L/);
});


test("campos textuais encerram antes do próximo rótulo clínico", () => {
  const biliary = getSchema("sepsis-biliary.emergency-gastro.v1");
  const text = "Mulher, 81 anos. PA 80/45 mmHg, SpO2 93% em cateter nasal 3 L/min, Glasgow 14. Noradrenalina 0,12 mcg/kg/min, PA 95/50 após ajuste. TC evidencia dilatação biliar e provável coledocolitíase. Unidade sem CPRE. Solicita-se transferência.";
  const fields = extractNarrative(text, biliary);
  assert.equal(fields.oxygenSupport.value, "cateter nasal 3 L/min");
  assert.equal(fields.vasopressor.value, "Noradrenalina 0,12 mcg/kg/min");
  assert.equal(fields.imaging.value, "TC evidencia dilatação biliar e provável coledocolitíase.");

  const twoDrugs = extractNarrative("Noradrenalina 0,2 mcg/kg/min, vasopressina 0,03 U/min.", biliary);
  assert.match(twoDrugs.vasopressor.value, /vasopressina 0,03/);

  const report = extractNarrative("TC de abdome: dilatação biliar. Coledocolitíase provável.", biliary);
  assert.match(report.imaging.value, /Coledocolitíase provável/);
});

// Família pressão e carimbo: consolida os casos de #164, #161, #89 e a parte de PA do #76.
test("PA em dezenas com x não grava a pressão dez vezes menor (#164)", () => {
  const neuro = getSchema("neurosurgical-emergency.neurosurgery.v1");
  const trauma = getSchema("polytrauma.trauma-surgery.v1");

  const cushing = extractNarrative("Homem, 58 anos. PA 18x10, FC 54, Glasgow 9.", neuro);
  assert.equal(cushing.sbp.value, 180);
  assert.equal(cushing.dbp.value, 100);

  assert.equal(extractNarrative("PA 16x10.", neuro).sbp.value, 160);
  assert.equal(extractNarrative("PA 16x10.", neuro).dbp.value, 100);
  assert.equal(extractNarrative("pressão arterial 12 x 8.", neuro).sbp.value, 120);
  assert.equal(extractNarrative("pressão arterial 12 x 8.", neuro).dbp.value, 80);
  assert.equal(extractNarrative("PA 12×8.", neuro).sbp.value, 120);
  assert.equal(extractNarrative("PA 8x5 em choque.", trauma).sbp.value, 80);
  assert.equal(extractNarrative("PA 8x5 em choque.", trauma).dbp.value, 50);

  const now = extractNarrative("PA 14x9 na admissão. PA 8x5.", trauma);
  assert.equal(now.sbp.value, 80);
  assert.equal(now.dbp.value, 50);

  assert.equal(extractNarrative("PA 100 x 70 após analgesia.", neuro).sbp.value, 100);
  assert.equal(extractNarrative("PA 100 x 70 após analgesia.", neuro).dbp.value, 70);
  assert.equal(extractNarrative("PA 92/58 mmHg.", neuro).sbp.value, 92);
  assert.equal(extractNarrative("PA 92/58 mmHg.", neuro).dbp.value, 58);
  assert.equal(extractNarrative("PA 70/40 em choque.", trauma).sbp.value, 70);
  assert.equal(extractNarrative("PA 70/40 em choque.", trauma).dbp.value, 40);
  assert.equal(extractNarrative("PAS 88. PAD 50.", trauma).sbp.value, 88);
  assert.equal(extractNarrative("PAS 88. PAD 50.", trauma).dbp.value, 50);
  assert.equal(extractNarrative("PA 2x2.", trauma).sbp.value, "");
  assert.equal(extractNarrative("PA 2x2.", trauma).dbp.value, "");
  assert.equal(extractNarrative("PA 120x80.", neuro).sbp.value, 120);
  assert.equal(extractNarrative("PA 120x80.", neuro).dbp.value, 80);
});

test("carimbo depois de PAS ou PAD não entra como pressão (#161)", () => {
  const schema = getSchema("acute-coronary-syndrome.cardiology.v1");

  const dated = extractNarrative("Homem, 62 anos. PAS 03/10: 92 mmHg. PAD 03/10: 58.", schema);
  assert.equal(dated.sbp.value, 92);
  assert.equal(dated.dbp.value, 58);

  const withClock = extractNarrative("Homem, 62 anos. PAS 03/10 22h: 92. PAD 14:30: 60.", schema);
  assert.equal(withClock.sbp.value, 92);
  assert.equal(withClock.dbp.value, 60);

  const withYear = extractNarrative("Homem, 62 anos. PAS 12/10/2026: 100. PAD 64.", schema);
  assert.equal(withYear.sbp.value, 100);
  assert.equal(withYear.dbp.value, 64);

  const stampOnly = extractNarrative("Homem, 62 anos. PAS 03/10. PAD 03/10. Sem nova medida.", schema);
  assert.equal(stampOnly.sbp.value, "");
  assert.equal(stampOnly.dbp.value, "");

  const plain = extractNarrative("Homem, 62 anos. PAS 88 mmHg. PAD 52. PA 120/80 na admissão.", schema);
  assert.equal(plain.sbp.value, 88);
  assert.equal(plain.dbp.value, 52);
  assert.equal(extractNarrative("Homem, 62 anos. PAS 80/50.", schema).sbp.value, 80);

  const pair = extractNarrative("Homem, 62 anos. PA 92/58 mmHg. PAS 80/50.", schema);
  assert.equal(pair.sbp.value, 92);
  assert.equal(pair.dbp.value, 58);

  const current = extractNarrative("Homem, 62 anos. PA 180/110 na admissão. PAS atual 03/10: 70.", schema);
  assert.equal(current.sbp.value, 70);
});

test("data do pronto atendimento não vira pressão arterial média (#89)", () => {
  const schema = getSchema("sepsis-biliary.emergency-gastro.v1");
  const dated = extractNarrative(
    "Mulher, 81 anos. Admitida no PAM 03/10. Sepse biliar. PAM 64 mmHg. Lactato 4,1. BT 12,9.",
    schema,
  );
  assert.equal(dated.map.value, 64);

  const withYear = extractNarrative(
    "Entrada no PAM 12/10/2026. Pressão arterial média 58 mmHg. Lactato 3,2.",
    schema,
  );
  assert.equal(withYear.map.value, 58);

  const dateOnly = extractNarrative("Veio ao PAM 03/10/2026. Sem registro de pressão arterial média.", schema);
  assert.equal(dateOnly.map.value, "");

  const spaced = extractNarrative("PAM 03 / 10. PAM 47 mmHg.", schema);
  assert.equal(spaced.map.value, 47);

  assert.equal(extractNarrative("PAM 40 mmHg em choque.", schema).map.value, 40);
  assert.equal(extractNarrative("PAM=58.", schema).map.value, 58);
  assert.equal(extractNarrative("pressão arterial média 72 mmHg.", schema).map.value, 72);
});

test("data do pronto atendimento não vira pressão arterial (#76, parte PA)", () => {
  const schema = getSchema("acute-coronary-syndrome.cardiology.v1");
  const dated = extractNarrative(
    "Homem, 62 anos. Entrada no PA 03/10. Dor torácica. PA 92/58 mmHg, FC 104, SpO2 94%.",
    schema,
  );
  assert.equal(dated.sbp.value, 92);
  assert.equal(dated.dbp.value, 58);

  const withYear = extractNarrative("Admitido no PA 12/10/2026. PA 80/45, FC 110.", schema);
  assert.equal(withYear.sbp.value, 80);
  assert.equal(withYear.dbp.value, 45);

  const dateOnly = extractNarrative("Veio ao PA 12/10/2026. Sem registro de pressão arterial.", schema);
  assert.equal(dateOnly.sbp.value, "");
  assert.equal(dateOnly.dbp.value, "");

  const wide = extractNarrative("pressão arterial 178/96 mmHg. PA 100 x 70 após analgesia.", schema);
  assert.equal(wide.sbp.value, 178);
  assert.equal(wide.dbp.value, 96);

  const shock = extractNarrative("PA 70/40 em choque.", schema);
  assert.equal(shock.sbp.value, 70);
  assert.equal(shock.dbp.value, 40);
});

test("revisão Graphify do #178: 30x10, hipotensão grave com barra e data seguida de hora", () => {
  const schema = getSchema("acute-coronary-syndrome.cardiology.v1");
  assert.equal(extractNarrative("PA 30x10.", schema).sbp.value, "");
  assert.equal(extractNarrative("PA 30x10.", schema).dbp.value, "");
  assert.equal(extractNarrative("PA 35/20 em choque refratário.", schema).sbp.value, 35);
  assert.equal(extractNarrative("PA 35/20 em choque refratário.", schema).dbp.value, 20);
  assert.equal(extractNarrative("PA 30/10.", schema).sbp.value, "");
  assert.equal(extractNarrative("PAS 03/10 14:30. Sem nova medida.", schema).sbp.value, "");
  assert.equal(extractNarrative("PAD 03/10 22h. Sem nova medida.", schema).dbp.value, "");
  assert.equal(extractNarrative("PAS 03/10 22h30.", schema).sbp.value, "");
  assert.equal(extractNarrative("PAS 03/10 14:30: 92.", schema).sbp.value, 92);
  assert.equal(extractNarrative("PA 60x40.", schema).sbp.value, 60);
  assert.equal(extractNarrative("PAS 92 há 2 h.", schema).sbp.value, 92);
  for (const malformed of ["PA 2x80.", "PA 80x2.", "PA 80/2.", "PA 50x120.", "PA 5/40."]) {
    assert.equal(extractNarrative(malformed, schema).sbp.value, "", malformed);
    assert.equal(extractNarrative(malformed, schema).dbp.value, "", malformed);
  }
  assert.equal(extractNarrative("PAD 58 há 1 hora.", schema).dbp.value, 58);
});
