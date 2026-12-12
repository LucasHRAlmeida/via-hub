import { EVAM_VERSION, PROVENANCE_ENTRY_SCHEMA, getFieldDefinition, getFieldMaxAgeHours } from "./schemas.js";

export function stampRecorded(now = new Date()) {
  const instant = now instanceof Date ? now : new Date(now);
  return Number.isNaN(instant.getTime()) ? new Date().toISOString() : instant.toISOString();
}

const number = (value) => {
  const parsed = Number(String(value).replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
};

const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

const excerptAround = (text, index, length) => {
  const start = Math.max(0, index - 38);
  const end = Math.min(text.length, index + length + 58);
  return clean(`${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`);
};

const matchOne = (text, expressions, valueGroup = 1, transform = clean) => {
  for (const expression of expressions) {
    expression.lastIndex = 0;
    const match = expression.exec(text);
    if (!match) continue;
    const value = transform(match[valueGroup], match);
    if (value === null || value === "") continue;
    return {
      value,
      excerpt: excerptAround(text, match.index, match[0].length),
      confidence: "heurística",
    };
  }
  return null;
};

// Leitura vigente x leitura anterior.
//
// Marcadores de leitura vigente: "agora", "atual/atuais", "atualmente",
// "no/neste momento", "está em", "é". Podem vir entre o rótulo e o número
// ("PA atual, 80/50"), antes do rótulo ("Atual: PA 80/50", "Sinais vitais
// atuais: PA ...") , logo depois do valor ("PA 80/50 agora") ou no cabeçalho da
// frase.
//
// Marcadores de leitura anterior: "na admissão", "à entrada", "na triagem",
// "basal", "de base", "ontem", "na origem" etc. Valem depois do número, com
// unidade e pontuação opcionais ("PA 180/110 mm Hg, na admissão"), no
// cabeçalho da frase ("Na admissão, PA 180/110. PA 80/50") ou no início da
// oração que precede o valor ("Atual: PA 80/50; na admissão PA 180/110"). Sem
// outro candidato, a leitura anterior permanece: é o único número do campo.
const CURRENT_WORD = String.raw`agora|neste\s+momento|no\s+momento|atualmente|atua(?:l|is)`;
// Mesmos rótulos e sinônimos aceitos pelos extratores (Temp, SpO₂, pO₂ etc.).
const VITAL_LABEL = String.raw`press[aã]o\s+arterial(?:\s+m[eé]dia)?|frequ[eê]ncia\s+card[ií]aca|frequ[eê]ncia\s+respirat[oó]ria|sat(?:ura[cç][aã]o)?(?:\s*(?:de\s+)?o\s*[2\u2082])?|temp(?:eratura)?|glasgow|ecgla|plaquetas?|bilirrubina(?:\s+total)?|creatinina|spo[2\u2082]|p(?:a)?o[2\u2082]|fio2|nihss|pam|pas|pad|tax|gcs|lactato|plaq|inr|ph|bt|pa|fc|fr|lac|cr`;
const CURRENT_MARKER = new RegExp(String.raw`(?:\b(?:${CURRENT_WORD}|em)\b|(?:é|está|esta)(?!\p{L}))`, "iu");
const CURRENT_BEFORE = new RegExp(String.raw`(?:${CURRENT_WORD})\s*[:,-]?\s*$`, "iu");
const CURRENT_HEADER = new RegExp(String.raw`\b(?:${CURRENT_WORD})\s*[:\u2013\u2014-]\s*$`, "iu");
const CURRENT_LEAD = new RegExp(String.raw`^\s*(?:${CURRENT_WORD})\s*[:,\u2013\u2014-]?\s*$`, "iu");
const CURRENT_LIST = new RegExp(String.raw`\b(?:${CURRENT_WORD})\s*[:\u2013\u2014-]\s*(?:${VITAL_LABEL})\b`, "iu");
const HISTORICAL_UNIT = String.raw`mm\s*hg|bpm|irpm|rpm|%|°\s*c|mmol\s*\/?\s*l|mg\s*\/?\s*dl|\/\s*mm[³3]|mil|k|ng\s*\/?\s*m?l`;
const HISTORICAL_PLACE = String.raw`(?:na|de|da|à|a)\s+(?:admiss[aã]o|entrada|triagem|chegada|cena)`;
const HISTORICAL_ORIGIN = String.raw`(?:na|no|da|de)\s+(?:(?:hospital|unidade|ps|upa)\s+de\s+)?origem`;
const HISTORICAL_PRIOR = String.raw`basal|pr[eé]vi[oa]|inicial|habitual|de\s+base|(?:de\s+)?(?:ontem|anteontem)|${HISTORICAL_ORIGIN}`;
const HISTORICAL_READING = new RegExp(
  String.raw`^\s*(?:${HISTORICAL_UNIT})?\s*[,;:()\u2013\u2014-]*\s*(?:${HISTORICAL_PLACE}|${HISTORICAL_PRIOR})\b`,
  "iu",
);
// Cabeçalho da frase (ou da oração), não um qualificador colado ao número
// anterior ("FR 16 basal, FR 36" continua com o 36).
const HISTORICAL_HEADER = new RegExp(
  String.raw`^\s*(?:(?:sinais(?:\s+vitais)?|sv|svv)\s*[:,;\u2013\u2014-]?\s*)?(?:(?:(?:na|de|da|à|a)\s+)?(?:admiss[aã]o|entrada|triagem|chegada|cena)|basal|pr[eé]vi[oa]|inicial|habitual|ontem|anteontem|de\s+base|${HISTORICAL_ORIGIN})\b`,
  "iu",
);
// Imediatamente depois do valor, com unidade opcional: "PA 80/50 agora".
const CURRENT_AFTER = new RegExp(String.raw`^\s*(?:${HISTORICAL_UNIT})?\s*,?\s*(?:${CURRENT_WORD})\b`, "iu");
// "hoje" ou "agora" no meio da frase devolve a leitura ao valor vigente
// ("Ontem PA 180 e hoje PA 80").
const CURRENT_IN_SENTENCE = new RegExp(String.raw`\b(?:hoje|${CURRENT_WORD})\b`, "iu");

// Leitura marcada como atual ("agora", "no momento", "atual") foi observada no
// instante da extração. Sem esse marcador, o TTL segue a heurística de
// reconhecimento em enrichFieldFreshness.
const publishReading = (hit) => ({
  value: hit.value,
  excerpt: hit.excerpt,
  confidence: hit.confidence,
  ...(hit.current ? { observedAt: stampRecorded() } : {}),
});

const sentenceBefore = (text, index, window = 180) =>
  text.slice(Math.max(0, index - window), index).split(/\n|\.(?=\s)/).pop() ?? "";

// Última oração antes do valor. A vírgula decimal ("1,2") não separa orações.
const clauseOf = (sentence) => sentence.split(/;|(?<!\d),|,(?!\d)/).pop() ?? "";

const isHistoricalReading = (text, match, after) => {
  if (HISTORICAL_READING.test(after)) return true;
  const sentence = sentenceBefore(text, match.index);
  const clause = clauseOf(sentence);
  if (clause !== sentence && HISTORICAL_HEADER.test(clause) && !CURRENT_IN_SENTENCE.test(clause)) return true;
  if (!HISTORICAL_HEADER.test(sentence)) return false;
  return !CURRENT_IN_SENTENCE.test(sentence);
};

const isCurrentReading = (text, match, after) => {
  if (CURRENT_MARKER.test(match[0])) return true;
  const before = text.slice(Math.max(0, match.index - 24), match.index);
  if (CURRENT_BEFORE.test(before) || CURRENT_AFTER.test(after)) return true;
  const sentence = sentenceBefore(text, match.index);
  return CURRENT_HEADER.test(sentence) || CURRENT_LEAD.test(sentence) || CURRENT_LIST.test(sentence);
};

function matchCurrentReading(text, expressions, valueGroup = 1, transform = number) {
  const grouped = expressions.map((expression) => {
    const flags = expression.flags.includes("g") ? expression.flags : `${expression.flags}g`;
    const found = [];
    for (const match of text.matchAll(new RegExp(expression.source, flags))) {
      const value = transform(match[valueGroup], match);
      if (value === null || value === "") continue;
      const after = text.slice(match.index + match[0].length);
      const historical = isHistoricalReading(text, match, after);
      found.push({
        value,
        excerpt: excerptAround(text, match.index, match[0].length),
        confidence: "heurística",
        // Uma leitura que nomeia a admissão é anterior mesmo com "atual" na frase.
        current: isCurrentReading(text, match, after) && !historical,
        historical,
      });
    }
    return found;
  });

  for (const found of grouped) {
    const current = found.filter((hit) => hit.current);
    if (current.length) return publishReading(current[current.length - 1]);
  }

  for (const found of grouped) {
    const unmarked = found.find((hit) => !hit.historical);
    if (unmarked) return publishReading(unmarked);
  }

  for (const found of grouped) {
    if (found.length) return publishReading(found[0]);
  }

  return null;
}

// Expressão de um campo lido por leitura vigente:
// [agora,] rótulo [marcador[,]] [é|está em] [:=] valor.
const READING_LEAD = String.raw`(?:(?:agora|no\s+momento)\s*,?\s+)?`;
const READING_MODIFIER = String.raw`(?:(?:${CURRENT_WORD})\s*,?\s*)?`;
const READING_VERB = String.raw`(?:(?:é|e|está|esta)(?!\p{L})\s+(?:em\s+)?|\bem\b\s+)?`;
const reading = (label, value, tail = String.raw`\b`) => new RegExp(
  String.raw`${READING_LEAD}\b(?:${label})\s*${READING_MODIFIER}${READING_VERB}[:=]?\s*${value}${tail}`,
  "iu",
);

// Família pressão (#164, #161, #89, #76-PA).
// Carimbo de data/hora depois de PAS/PAD: "03/10", "12/10/2026", "03/10 22h", "14:30".
// O fim do carimbo usa (?![\p{L}\d]) e não \b: em JS, \b é ASCII e "92 há" passaria por "92 h".
// O número seguinte é a pressão; carimbo sem número deixa o campo vazio.
const PRESSURE_STAMP = String.raw`(?:(?:3[01]|[12]\d|0[1-9]|[1-9])\s*\/\s*(?:1[0-2]|0[1-9]|[1-9])(?:\s*\/\s*\d{2,4})?(?:\s+(?:\d{1,2}:\d{2}|\d{1,2}\s*h(?![\p{L}\d])))?(?![\p{L}\d])|\d{1,2}:\d{2}(?!\d)|\d{1,2}\s*h(?![\p{L}\d]))`;
const ISOLATED_PRESSURE = String.raw`(?:(?:${PRESSURE_STAMP})\s*[:=]?\s*|(?!${PRESSURE_STAMP}))(\d{2,3})`;
// Hora logo depois do número ("03/10 14:30", "03/10 22h", "22h30") é carimbo, não pressão.
const ISOLATED_PRESSURE_TAIL = String.raw`(?!\d)(?!\s*(?::\d|h(?!\p{L})))`;

// Par de PA lido no fim do trecho casado ("PA 18x10", "PA 92/58").
// Barra com forma de data (dia 1–31 / mês 1–12: "PA 03/10", "PA 12/10/2026") não é
// pressão; fora dessa forma o par vale em mmHg, inclusive hipotensão grave ("35/20").
// "x" em dezenas é notação de enfermagem: "18x10" é 180/100 e "8x5" é 80/50.
// Com "x", o par vale em mmHg só com sistólica >= 40; fora disso e fora de
// 4–24 / 3–14 na escala de dezenas, não é pressão ("2x2", "30x10").
const BP_PAIR_AT_END = /(\d{1,3})\s*([x×/])\s*(\d{1,3})$/u;
const bloodPressureScale = (raw, match) => {
  const value = number(raw);
  if (value === null) return null;
  const pair = BP_PAIR_AT_END.exec(String(match[0]));
  if (!pair) return value;
  const systolic = number(pair[1]);
  const diastolic = number(pair[3]);
  // Par em mmHg só com diastólica >= 10 e menor que a sistólica ("80/2", "50x120" não são pressão).
  const plausibleMmHg = systolic >= 40 && diastolic >= 10 && diastolic < systolic;
  if (pair[2] === "/") {
    const dateShaped = systolic >= 1 && systolic <= 31 && diastolic >= 1 && diastolic <= 12;
    if (dateShaped) return null;
    return diastolic >= 10 && diastolic < systolic ? value : null;
  }
  if (systolic >= 40) return plausibleMmHg ? value : null;
  if (systolic < 4 || systolic > 24 || diastolic < 3 || diastolic > 14) return null;
  return value * 10;
};

const yesNoText = (positive, negative = null) => (text) => {
  const positiveResult = matchOne(text, positive, 0, clean);
  if (positiveResult) return { ...positiveResult, value: "Sim — " + positiveResult.value };
  if (negative) {
    const negativeResult = matchOne(text, negative, 0, clean);
    if (negativeResult) return { ...negativeResult, value: "Não — " + negativeResult.value };
  }
  return null;
};


/**
 * Parse observedAt from ISO-8601 or epoch milliseconds/seconds string.
 * Returns Date or null. Transparent heuristic — does not invent timestamps.
 */
export function parseObservedAt(value) {
  if (value === null || typeof value === "undefined" || value === "") return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  const raw = String(value).trim();
  if (/^\d{10,13}$/.test(raw)) {
    const n = Number(raw);
    const ms = raw.length === 10 ? n * 1000 : n;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Freshness bands (Pilot A):
 * - fresh: age < 50% of maxAgeHours
 * - stale: age >= 50% and < maxAgeHours
 * - expired: age >= maxAgeHours
 * Returns null when observedAt or maxAgeHours is unavailable.
 */
export function computeFreshness(observedAt, maxAgeHours, now = new Date()) {
  const observed = parseObservedAt(observedAt);
  const maxAge = Number(maxAgeHours);
  if (!observed || !Number.isFinite(maxAge) || maxAge <= 0) return null;
  const ageMs = now.getTime() - observed.getTime();
  if (!Number.isFinite(ageMs) || ageMs < 0) return null;
  const ageHours = ageMs / 3_600_000;
  if (ageHours >= maxAge) return "expired";
  if (ageHours >= maxAge * 0.5) return "stale";
  return "fresh";
}

export function deriveValidUntil(observedAt, maxAgeHours) {
  const observed = parseObservedAt(observedAt);
  const maxAge = Number(maxAgeHours);
  if (!observed || !Number.isFinite(maxAge) || maxAge <= 0) return null;
  return new Date(observed.getTime() + maxAge * 3_600_000).toISOString();
}

/**
 * Attach TTL provenance when the field has maxAgeHours and an observedAt
 * (explicit on the field, or derived from hoursSinceRecognition for lab/vital fields).
 * Heuristic: if hoursSinceRecognition is known and the field has a value, treat
 * "estado atual / laboratório" as observed roughly that many hours ago.
 */
export function enrichFieldFreshness(fields, { now = new Date() } = {}) {
  const hours = Number(fields.hoursSinceRecognition?.value);
  const derivedObserved = Number.isFinite(hours) && hours >= 0
    ? new Date(now.getTime() - hours * 3_600_000).toISOString()
    : null;

  for (const [key, item] of Object.entries(fields)) {
    if (!item || item.value === "" || item.value === null || typeof item.value === "undefined") continue;
    const maxAge = getFieldMaxAgeHours(key);
    if (maxAge === null) continue;

    const observedAt = item.observedAt || derivedObserved;
    if (!observedAt) continue;

    const validUntil = item.validUntil || deriveValidUntil(observedAt, maxAge);
    const freshness = computeFreshness(observedAt, maxAge, now);
    fields[key] = {
      ...item,
      observedAt: parseObservedAt(observedAt)?.toISOString?.() ?? String(observedAt),
      validUntil,
      freshness,
      maxAgeHours: maxAge,
    };
  }
  return fields;
}

/**
 * Troponina seriada: a última dosagem (ou a menção positiva) prevalece sobre
 * uma negativa anterior. "sem/não/negou" imediatamente antes do termo não vira
 * resultado elevado. Só lê o valor sintaticamente ligado à menção (não varre
 * outros analitos na mesma oração). O ponto entre dígitos não fecha o trecho.
 * A vírgula pode separar o nome do resultado e permanece na cauda; o valor lido
 * é o do início, não um ng/L posterior (BNP, CK-MB). Uma dosagem marcada como
 * atual ("atualmente", "neste momento") leva observedAt, como as demais leituras.
 */
function extractTroponin(text) {
  // Cauda: ponto de oração encerra; vírgula e ponto entre dígitos permanecem.
  // A próxima menção de troponina fica de fora, para a dosagem seriada competir.
  const expression = /\b(?:(sem|n[aã]o|negou(?:\s+que)?)\s+)?(?:\d+\s*[ªa]\s+)?(troponina|trop)\b((?:(?!\b(?:\d+\s*[ªa]\s+)?(?:troponina|trop)\b)[^\n.;]|[.](?=\d)){0,80})/giu;
  let best = null;

  for (const match of text.matchAll(expression)) {
    const parsed = parseTroponinMention(match[1] || "", match[2], match[3] || "");
    if (!parsed) continue;
    if (!best || parsed.rank > best.rank || (parsed.rank === best.rank && match.index > best.index)) {
      best = { ...parsed, index: match.index, length: match[0].length };
    }
  }

  if (!best) return null;
  return {
    value: best.value,
    excerpt: excerptAround(text, best.index, best.length),
    confidence: "heurística",
    ...(best.current ? { observedAt: stampRecorded() } : {}),
  };
}

function parseTroponinMention(negation, keyword, tail) {
  // "Troponina I", "Troponina (T)" e "ultrassensível" qualificam o ensaio.
  // "troponina de 3 horas: 420 ng/L" — o valor vem após o marcador temporal.
  let rest = String(tail).replace(
    /^(?:[\s-]+\(?(?:ultrassens[ií]vel|de\s+alta\s+sensibilidade|us|hs|tni|tnt|i|t)\b\)?)+/iu,
    "",
  );
  rest = rest.replace(/^(?:\s+de\s+\d+(?:[.,]\d+)?\s*horas?)?/iu, "");
  // "atualmente", "neste momento", "é/está (em)" ficam entre o nome e o resultado.
  const beforeMarker = rest;
  rest = rest.replace(
    /^\s*(?:(?:atual(?:mente)?|neste\s+momento)(?:\s+(?:é|está|esta)(?:\s+em)?)?|(?:é|está|esta)(?:\s+em)?|em)(?!\p{L})\s*/iu,
    "",
  );
  const current = rest !== beforeMarker;
  const unitOf = (raw) => (/m/i.test(raw) ? "ng/mL" : "ng/L");
  const quantified = rest.match(/^\s*(?:[,:=]|[-–—])?\s*(\d+(?:[.,]\d+)?)\s*(ng\s*\/?\s*m?l)\b/iu);
  const qualitative = rest.match(/^\s*(?:[,:=]|[-–—])?\s*(positiva|negativa|normal|elevada|n[aã]o\s+elevada)\b/iu);
  const bareNumber = rest.match(/^\s*(?:[,:=]|[-–—])?\s*(\d+(?:[.,]\d+)?)\b/iu);

  if (negation) {
    if (quantified) {
      return { rank: 0, current, value: clean(`${negation} ${keyword} ${quantified[1]} ${unitOf(quantified[2])}`) };
    }
    if (qualitative) {
      return { rank: 0, current, value: clean(`${negation} ${keyword} ${qualitative[1]}`) };
    }
    return { rank: 0, current, value: clean(`${negation} ${keyword}`) };
  }

  if (quantified) {
    return { rank: 3, current, value: clean(`${keyword} ${quantified[1]} ${unitOf(quantified[2])}`) };
  }

  if (qualitative) {
    const token = qualitative[1];
    const rank = /^(positiva|elevada)/iu.test(token) ? 2 : 1;
    return { rank, current, value: clean(`${keyword} ${token}`) };
  }

  if (bareNumber) {
    return { rank: 3, current, value: clean(`${keyword} ${bareNumber[1]}`) };
  }

  return null;
}

/**
 * A primeira menção só entra se o exame foi feito.
 * "Sem TC", "Não há TC", "Não realizou TC" e "TC não realizada" não ocultam
 * a tomografia, a ressonância ou o ultrassom que vêm depois.
 */
const IMAGING_STOP = /\.\s+(?=(?:unidade|servi[cç]o|hospital|solicit|encaminh|aguard|paciente|plano|conduta|pa|pam|fc|fr|spo2|glasgow|lactato|creatinina|bilirrubina|troponina|ecg|noradrenalina)\b)/iu;

function extractImaging(text) {
  // "angiotensina" não é exame. AngioTC / angiografia continuam válidas.
  const keyword = /\b(?:tc|tomografia|rm|resson[aâ]ncia|ultrassom|usg|colangio(?:rm)?|angio(?!tensin)(?:tc)?)/giu;
  const negatedBefore = /\b(?:sem|n[aã]o(?:\s+h[aá]|\s+(?:realizou|realizaram|fez|foi(?:\s+feit[oa])?))?)\s+$/iu;
  const negatedAfter = /^[\s:;,.\u2013\u2014-]+n[aã]o\s+(?:realizad|feit|dispon)/iu;

  for (const match of text.matchAll(keyword)) {
    const start = match.index;
    const before = text.slice(Math.max(0, start - 48), start);
    if (negatedBefore.test(before)) continue;
    const after = text.slice(start + match[0].length, start + match[0].length + 48);
    if (negatedAfter.test(after)) continue;

    const lineEnd = text.indexOf("\n", start);
    const limit = start + match[0].length + 220;
    let end = lineEnd === -1 ? Math.min(text.length, limit) : Math.min(lineEnd, limit);
    // Frase seguinte que trata de outro assunto (unidade, solicitação,
    // sinais vitais, laboratório) não pertence ao laudo de imagem.
    const nextTopic = IMAGING_STOP.exec(text.slice(start, end));
    if (nextTopic) end = start + nextTopic.index + 1;
    const value = clean(text.slice(start, end));
    if (!value) continue;

    return {
      value,
      excerpt: excerptAround(text, start, end - start),
      confidence: "heurística",
    };
  }

  return null;
}

// Cauda de campos textuais: a vírgula ou o ponto e vírgula seguidos de outro
// rótulo clínico encerram o campo ("cateter nasal 3 L/min, Glasgow 14" não
// leva o Glasgow para o suporte de oxigênio).
const CLINICAL_LABELS = "glasgow|gcs|ecgla|pam|pas|pad|pa|fc|fr|spo2|sat|temp|tax|lactato|creatinina|bilirrubina|plaquetas|inr|ph|troponina|ecg|nihss|pupilas?";
const VASOPRESSOR_NAMES = "noradrenalina|norepinefrina|vasopressina|adrenalina|epinefrina|dopamina";
const tailUntilLabel = (labels) => `(?:(?![,;]\\s*(?:${labels})\\b)[^\\n.;]|[.,](?=\\d)){0,80}`;

const EXTRACTORS = Object.freeze({
  age: (text) => matchOne(text, [
    // "81 a" abrevia anos. "2 a 3" é intervalo (dias, horas), não idade.
    /\b(?:idade|paciente(?:\s+com)?|mulher|homem)\s*[:=,-]?\s*(\d{1,3})\s*(?:anos?|a\b(?!\s*\d))/iu,
    /\b(\d{1,3})\s*anos?\b/iu,
  ], 1, number),
  sex: (text) => matchOne(text, [
    /\bsexo\s*[:=]\s*(feminino|masculino|fem\.?|masc\.?|f|m)\b/iu,
    /\b(mulher|homem)\s*[,;:-]?\s*(?:de\s+)?\d{1,3}\s*anos?\b/iu,
  ]),
  // Explicit recognition must win over an earlier incidental "há N horas"
  // (antibiotic duration, pain onset). Otherwise derived TTL observedAt follows
  // the wrong interval and an expired lactate can be stamped fresh.
  // A qualifier between "há" and the number ("cerca de", "mais de",
  // "aproximadamente", "umas") is still that recognition interval. Without it
  // the next "há N horas" is stored, or the field stays blank and the lactate
  // is stamped fresh.
  hoursSinceRecognition: (text) => matchOne(text, [
    /\breconheci(?:mento|d(?:os|as|o|a))\b[^\n.]{0,80}?\bh[aá]\s*(?:cerca\s+de\s+|mais\s+ou\s+menos\s+|mais\s+de\s+|pelo\s+menos\s+|aproximadamente\s+|aprox\.?\s+|umas\s+)?(\d+(?:[.,]\d+)?)\s*(?:h|horas?)\b/iu,
    /\b(?:há|ha|desde)\s*(?:cerca\s+de\s+|mais\s+ou\s+menos\s+|mais\s+de\s+|pelo\s+menos\s+|aproximadamente\s+|aprox\.?\s+|umas\s+)?(\d+(?:[.,]\d+)?)\s*(?:h|horas?)\b/iu,
    /\btempo\s*(?:desde\s+reconhecimento)?\s*[:=]\s*(\d+(?:[.,]\d+)?)\s*(?:h|horas?)?\b/iu,
  ], 1, number),
  // "80/50mmHg" cola a unidade no número: (?!\d) em vez de \b.
  sbp: (text) => matchCurrentReading(text, [
    reading(String.raw`pa|press[aã]o\s+arterial`, String.raw`(\d{1,3})\s*[x×/]\s*\d{1,3}`, String.raw`(?!\d)`),
    reading("pas", ISOLATED_PRESSURE, ISOLATED_PRESSURE_TAIL),
  ], 1, bloodPressureScale),
  dbp: (text) => matchCurrentReading(text, [
    reading(String.raw`pa|press[aã]o\s+arterial`, String.raw`\d{1,3}\s*[x×/]\s*(\d{1,3})`, String.raw`(?!\d)`),
    reading("pad", ISOLATED_PRESSURE, ISOLATED_PRESSURE_TAIL),
  ], 1, bloodPressureScale),
  // "PAM 03/10" é pronto atendimento + data: a barra do calendário não é mmHg.
  map: (text) => matchCurrentReading(text, [
    reading(String.raw`pam|press[aã]o\s+arterial\s+m[eé]dia`, String.raw`(\d{2,3})`, String.raw`(?!\d)(?!\s*\/\s*\d)`),
  ]),
  heartRate: (text) => matchCurrentReading(text, [
    reading(String.raw`fc|frequ[eê]ncia\s+card[ií]aca`, String.raw`(\d{2,3})\s*(?:bpm)?`),
  ]),
  respiratoryRate: (text) => matchCurrentReading(text, [
    reading(String.raw`fr|frequ[eê]ncia\s+respirat[oó]ria`, String.raw`(\d{1,2})\s*(?:irpm|rpm)?`),
  ]),
  spo2: (text) => matchCurrentReading(text, [
    // Fluxo (L, L/min, litros, lpm) não é saturação. (?!\d) evita backtrack
    // de "10 L/min" para SpO₂=1. SatO2 e SpO₂ são a mesma grandeza.
    reading(
      String.raw`spo[2\u2082]|sat(?:ura[cç][aã]o)?(?:\s*(?:de\s+)?o\s*[2\u2082])?`,
      String.raw`(\d{1,3})(?!\d)(?!\s*l(?:pm|itros?)?\b)\s*%?`,
      "",
    ),
  ]),
  temperature: (text) => matchCurrentReading(text, [
    reading(String.raw`temp(?:eratura)?|tax`, String.raw`(\d{2}(?:[.,]\d)?)\s*(?:°?c)?`),
  ]),
  gcs: (text) => matchCurrentReading(text, [
    reading(String.raw`glasgow|ecgla|gcs`, String.raw`(\d{1,2})(?:\s*\/\s*15)?`),
  ]),
  oxygenSupport: (text) => matchOne(text, [
    new RegExp(`\\b((?:cateter\\s+nasal|m[aá]scara\\s+(?:com\\s+)?reservat[oó]rio|venturi|alto\\s+fluxo|cnaf|vni|cpap|bipap|ventila[cç][aã]o\\s+mec[aâ]nica|i\\.?o\\.?t\\.?)${tailUntilLabel(`${CLINICAL_LABELS}|${VASOPRESSOR_NAMES}`)})`, "iu"),
  ]),
  vasopressor: (text) => matchOne(text, [
    new RegExp(`\\b((?:${VASOPRESSOR_NAMES})${tailUntilLabel(CLINICAL_LABELS)})`, "iu"),
  ]),
  lactate: (text) => matchCurrentReading(text, [
    reading(String.raw`lactato|lac`, String.raw`(\d+(?:[.,]\d+)?)\s*(?:mmol\/?l)?`),
  ]),
  creatinine: (text) => matchCurrentReading(text, [
    reading(String.raw`creatinina|cr`, String.raw`(\d+(?:[.,]\d+)?)\s*(?:mg\/?dl)?`),
  ]),
  bilirubin: (text) => matchCurrentReading(text, [
    reading(String.raw`bilirrubina\s+total|bt`, String.raw`(\d+(?:[.,]\d+)?)\s*(?:mg\/?dl)?`),
  ]),
  platelets: (text) => matchCurrentReading(text, [
    reading(String.raw`plaquetas?|plaq`, String.raw`(\d+(?:[.,]\d+)?)\s*(?:mil|k|\/mm3|\/mm³)?`),
  ]),
  inr: (text) => matchCurrentReading(text, [
    reading("inr", String.raw`(\d+(?:[.,]\d+)?)`),
  ]),
  troponin: extractTroponin,
  ph: (text) => matchCurrentReading(text, [
    reading("ph", String.raw`(\d[.,]\d{1,3})`),
  ]),
  pao2: (text) => matchCurrentReading(text, [
    // Gasometria usa pO2, PO2 e PaO₂ para a mesma grandeza. Sem o sinônimo,
    // a PaO2 da admissão ocupa o campo e a hipoxemia atual desaparece.
    // pCO2/PaCO2 não casam: o "c" interrompe p(?:a)?o.
    reading(String.raw`p(?:a)?o[2\u2082]`, String.raw`(\d{2,3})\s*(?:mmhg)?`),
  ]),
  fio2: (text) => matchCurrentReading(text, [
    reading("fio2", String.raw`(\d{1,3})\s*%?`, ""),
  ]),
  nihss: (text) => matchCurrentReading(text, [
    reading("nihss", String.raw`(\d{1,2})`),
  ]),
  pupilExam: (text) => matchOne(text, [
    /\b(pupilas?[^\n.;]{0,90})/iu,
  ]),
  focalDeficit: (text) => matchOne(text, [
    /\b((?:hemiparesia|hemiplegia|afasia|disartria|desvio\s+do\s+olhar|d[eé]ficit\s+focal)[^\n.;]{0,90})/iu,
  ]),
  ecg: (text) => matchOne(text, [
    // ECGL/ECGLA é Glasgow, não o traçado. O eletrocardiograma posterior continua válido.
    /\b(ecg(?!l(?:a)?\b)[^\n]{0,180})/iu,
    /\b(eletrocardiograma[^\n]{0,180})/iu,
  ]),
  imaging: extractImaging,
  injuryMechanism: (text) => matchOne(text, [
    /\b((?:colis[aã]o|capotamento|atropelamento|queda|ferimento\s+por|trauma\s+(?:contuso|penetrante))[^\n.;]{0,120})/iu,
  ]),
  hemorrhage: yesNoText([
    // "negado/negada" depois do achado, ou "nega/negou" imediatamente antes, não é hemorragia presente.
    /(?<!\b(?:nega(?:-se)?|negou)\s+)\b(?:hemorragia|sangramento)\s+(?:ativo|importante|maci[cç]o|n[aã]o\s+controlado)\b(?!\s*,?\s*negad[oa]\b)/iu,
    /(?<!\b(?:nega(?:-se)?|negou)\s+)\bchoque\s+hemorr[aá]gico\b(?!\s*,?\s*negad[oa]\b)/iu,
  ], [
    /\bsem\s+(?:hemorragia|sangramento)\s+ativ[oa]\b/iu,
    /\b(?:nega(?:-se)?|negou)\s+(?:hemorragia|sangramento)\s+(?:ativo|importante|maci[cç]o)\b/iu,
    /\b(?:hemorragia|sangramento)\s+(?:ativo|importante|maci[cç]o|n[aã]o\s+controlado)\s*,?\s*negad[oa]\b/iu,
    /\b(?:nega(?:-se)?|negou)\s+choque\s+hemorr[aá]gico\b/iu,
    /\bchoque\s+hemorr[aá]gico\s*,?\s*negad[oa]\b/iu,
  ]),
});

export function redactDirectIdentifiers(text) {
  // NNNN-NNNN sem país, DDD entre parênteses ou nono dígito é faixa
  // (1000-2000 mL, 0800-1600, 2019-2024), não telefone.
  const phone = /(?<![\d])(?:\+55[\s-]*)?(?:\(?\d{2}\)?[\s-]*)?9\s*\d{4}[-\s]?\d{4}\b|\+\s?55[\s-]*\(?\d{2}\)?[\s-]*\d{4}[-\s]?\d{4}\b|\(\d{2}\)[\s-]*\d{4}[-\s]?\d{4}\b/g;
  return String(text ?? "")
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, "[CPF REDIGIDO]")
    .replace(/\b\d{15}\b/g, "[CNS REDIGIDO]")
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/giu, "[E-MAIL REDIGIDO]")
    .replace(phone, "[TELEFONE REDIGIDO]");
}

export function extractNarrative(text, schema) {
  const source = String(text ?? "");
  const fields = {};

  for (const key of schema.fields) {
    const extracted = EXTRACTORS[key]?.(source) ?? null;
    const recorded = stampRecorded();
    fields[key] = extracted
      ? { ...extracted, origin: "extração automática", recorded }
      : { value: "", excerpt: "", confidence: "não localizado", origin: "revisão humana", recorded };
  }

  if (!fields.interventionNeeded.value) {
    fields.interventionNeeded = {
      value: schema.defaultIntervention,
      excerpt: "",
      confidence: "template",
      origin: "template selecionado",
      recorded: stampRecorded(),
    };
  }

  if (!fields.capabilityNeeded.value) {
    fields.capabilityNeeded = {
      value: schema.defaultCapability,
      excerpt: "",
      confidence: "template",
      origin: "template selecionado",
      recorded: stampRecorded(),
    };
  }

  enrichFieldFreshness(fields);
  return fields;
}

export function missingRequiredFields(fields, schema) {
  return schema.required.filter((key) => {
    const value = fields[key]?.value;
    return value === "" || value === null || typeof value === "undefined";
  });
}

export function buildEnvelope({ sourceText, schema, fields, includeSource = false }) {
  const missing = missingRequiredFields(fields, schema);
  const data = {};
  const provenance = {};
  const generatedAt = stampRecorded();

  // Ensure TTL/freshness is computed even when fields were edited in the UI.
  enrichFieldFreshness(fields);

  for (const key of schema.fields) {
    const item = fields[key] ?? { value: "" };
    data[key] = item.value === "" ? null : item.value;
    const entry = {
      origin: item.origin ?? "revisão humana",
      confidence: item.confidence ?? "não informado",
      excerpt: item.excerpt || null,
      recorded: item.recorded || generatedAt,
    };
    // Pilot A TTL: critical clinical fields may carry observedAt / validUntil / freshness.
    if (item.observedAt) entry.observedAt = item.observedAt;
    if (item.validUntil) entry.validUntil = item.validUntil;
    if (item.freshness) entry.freshness = item.freshness;
    if (item.maxAgeHours != null) entry.maxAgeHours = item.maxAgeHours;
    provenance[key] = entry;
  }

  return {
    resourceType: "EVAMRegulationEnvelope",
    evamVersion: EVAM_VERSION,
    schema: {
      id: schema.id,
      version: schema.version,
      syndrome: schema.syndrome,
      specialty: schema.specialty,
    },
    generatedAt,
    status: missing.length ? "INCOMPLETE_REQUIRES_HUMAN_REVIEW" : "STRUCTURED_REQUIRES_HUMAN_VALIDATION",
    data,
    missingCritical: missing,
    provenance,
    sourceNarrative: includeSource ? sourceText : undefined,
    governance: {
      syntheticOrDeidentifiedOnly: true,
      automatedExtractionIsDiagnostic: false,
      humanValidationRequired: true,
      decisionSupportProvided: false,
    },
  };
}

export function buildJsonSchema(schema) {
  const properties = {};
  for (const key of schema.fields) {
    const field = getFieldDefinition(key);
    const property = {
      title: field.label,
      type: field.type === "number" ? ["number", "null"] : ["string", "null"],
    };
    if (field.unit) property["x-unit"] = field.unit;
    properties[key] = property;
  }

  const provenanceProperties = {};
  for (const key of schema.fields) {
    provenanceProperties[key] = PROVENANCE_ENTRY_SCHEMA;
  }

  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: `https://iniciativa-via.com/via-hub/regulacao-federal-ia/evam/schemas/${schema.id}.schema.json`,
    title: schema.title,
    description: schema.purpose,
    type: "object",
    additionalProperties: false,
    properties,
    required: schema.required,
    "x-evam": {
      templateId: schema.id,
      version: schema.version,
      syndrome: schema.syndrome,
      specialty: schema.specialty,
      humanValidationRequired: true,
    },
    "x-provenance": {
      description: "Contrato de proveniência por campo do envelope EVAMRegulationEnvelope.provenance.",
      type: "object",
      additionalProperties: false,
      properties: provenanceProperties,
    },
  };
}

export function formatRegulatoryText(envelope) {
  const lines = [
    "EVAM — RESUMO REGULATÓRIO ESTRUTURADO",
    `Template: ${envelope.schema.syndrome} | ${envelope.schema.specialty}`,
    `Versão: ${envelope.schema.id}@${envelope.schema.version}`,
    `Status: ${envelope.status}`,
    "",
  ];

  let activeGroup = "";
  for (const [key, value] of Object.entries(envelope.data)) {
    if (value === null || value === "") continue;
    const field = getFieldDefinition(key);
    if (field.group !== activeGroup) {
      activeGroup = field.group;
      lines.push(activeGroup.toUpperCase());
    }
    const fresh = envelope.provenance?.[key]?.freshness;
    const freshNote = fresh ? ` [${fresh}]` : "";
    lines.push(`- ${field.label}: ${value}${field.unit ? ` ${field.unit}` : ""}${freshNote}`);
  }

  lines.push("", "CAMPOS CRÍTICOS AUSENTES");
  if (envelope.missingCritical.length) {
    for (const key of envelope.missingCritical) {
      lines.push(`- ${getFieldDefinition(key).label}`);
    }
  } else {
    lines.push("- Nenhum campo obrigatório do template está vazio.");
  }

  lines.push(
    "",
    "GOVERNANÇA",
    "- Extração heurística; validação humana obrigatória.",
    "- O conversor não diagnostica, prioriza, recomenda destino ou substitui regulação clínica.",
    "- Usar somente casos sintéticos ou adequadamente desidentificados nesta versão pública.",
  );

  return lines.join("\n");
}
