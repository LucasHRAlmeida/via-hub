const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const dir = path.join(__dirname, "..", "escala-movel-evidencia");
const engine = require(path.join(dir, "faq-engine.js"));
const { normalize, respond, respondCard, emptyMemory } = engine;

// Corpus de teste mínimo e sintético; não reproduz o corpus publicado.
const cards = [
  { id: "nnt", title: "NNT", aliases: ["numero necessario para tratar", "quantos tratar"], status: "teste", summary: "s", paragraphs: ["p"], section: "#nnt", sources: ["s1"], related: ["rar"] },
  { id: "rar", title: "Redução absoluta de risco", aliases: ["rar", "diferenca de risco"], status: "teste", summary: "s", paragraphs: [], section: "#rar", sources: [], related: ["nnt"] },
  { id: "ic", title: "Intervalo de confiança", aliases: ["ic 95", "confianca", "margem"], status: "teste", summary: "s", paragraphs: [], section: "#ic", sources: [], related: [] },
  { id: "peso", title: "Peso da evidência", aliases: ["peso", "margem de evidencia"], status: "teste", summary: "s", paragraphs: [], section: "#peso", sources: [], related: [] }
];

// Normalização: acentos, caixa, pontuação, vírgula decimal.
assert.equal(normalize("Número NECESSÁRIO, para tratar?"), "numero necessario para tratar");
assert.equal(normalize("IC 95,5%"), "ic 95.5%");
assert.equal(normalize("  "), "");
assert.equal(normalize(null), "");

// Correspondência com e sem acento resolve o mesmo card.
for (const q of ["Qual o número necessário para tratar?", "numero necessario para tratar", "O que é NNT?"]) {
  const r = respond(q, cards, emptyMemory());
  assert.equal(r.kind, "match", q);
  assert.equal(r.cards[0].id, "nnt", q);
  assert.equal(r.memory.lastId, "nnt", q);
}
assert.equal(respond("intervalo de confiança", cards).cards[0].id, "ic");

// Fronteira de palavra: alias não casa dentro de outra palavra.
assert.equal(respond("pesos e pesadelos", cards).kind, "fallback");

// Desconhecido: não coberto, sem card inventado e sem perder a memória.
const unknown = respond("qual a dose de amoxicilina?", cards, { lastId: "ic" });
assert.equal(unknown.kind, "fallback");
assert.deepEqual(unknown.cards, []);
assert.equal(unknown.memory.lastId, "ic");

// Saudação e pedido de temas.
assert.equal(respond("oi", cards).kind, "greeting");
assert.equal(respond("Olá!", cards).kind, "greeting");
assert.equal(respond("", cards).kind, "greeting");

// Ambiguidade: dois temas não relacionados empatados pedem escolha.
const amb = respond("margem", cards.map((c) => (c.id === "peso" ? { ...c, aliases: ["margem"] } : c)));
assert.equal(amb.kind, "clarify");
assert.deepEqual(amb.cards.map((c) => c.id).sort(), ["ic", "peso"]);
// Temas relacionados entre si não geram pedido de escolha.
assert.equal(respond("nnt e rar", cards).kind, "match");

// Seguimento: "explique melhor" mantém o último card.
let mem = respond("o que é NNT", cards, emptyMemory()).memory;
for (const q of ["Explique melhor", "não entendi", "mais detalhes", "dá um exemplo"]) {
  const r = respond(q, cards, mem);
  assert.equal(r.kind, "match", q);
  assert.equal(r.cards[0].id, "nnt", q);
  mem = r.memory;
}
// Seguimento com tema novo vai para o tema novo.
assert.equal(respond("explique melhor o intervalo de confiança", cards, mem).cards[0].id, "ic");
// Seguimento sem memória é não coberto.
assert.equal(respond("explique melhor", cards, emptyMemory()).kind, "fallback");
// Memória apontando para card inexistente é descartada.
assert.equal(respond("explique melhor", cards, { lastId: "fantasma" }).kind, "fallback");

// respondCard: cliques em temas e relacionados.
assert.equal(respondCard("rar", cards).cards[0].id, "rar");
assert.equal(respondCard("rar", cards).memory.lastId, "rar");
assert.equal(respondCard("nao-existe", cards).kind, "fallback");

// Corpus ausente ou malformado não quebra.
assert.equal(respond("nnt", undefined).kind, "fallback");
assert.equal(respond("nnt", [null, { id: 1 }]).kind, "fallback");

// Determinismo: o motor devolve os próprios objetos do corpus, sem compor texto.
assert.equal(respond("nnt", cards).cards[0], cards[0]);

// Restrições de privacidade e de DOM nos arquivos do widget.
const engineSrc = fs.readFileSync(path.join(dir, "faq-engine.js"), "utf8");
const widgetSrc = fs.readFileSync(path.join(dir, "faq-widget.js"), "utf8");
const css = fs.readFileSync(path.join(dir, "faq-widget.css"), "utf8");
for (const [name, src] of [["faq-engine.js", engineSrc], ["faq-widget.js", widgetSrc]]) {
  for (const banned of [/\bfetch\s*\(/, /XMLHttpRequest/, /localStorage/, /sessionStorage/, /indexedDB/, /document\.cookie/, /sendBeacon/, /WebSocket/, /innerHTML/, /outerHTML/, /insertAdjacentHTML/, /\beval\s*\(/, /new Function/, /import\s*\(/]) {
    assert.doesNotMatch(src, banned, `${name} usa ${banned}`);
  }
}
assert.ok(widgetSrc.includes("FAQ · Entender os cálculos"));
assert.ok(widgetSrc.includes("showModal"));
assert.ok(widgetSrc.includes("explicacoes.html"));
assert.ok(widgetSrc.includes("Explicação completa"));
for (const id of widgetSrc.match(/id: "[^"]+"/g) || []) assert.match(id, /id: "faq-/, `id fora do prefixo: ${id}`);
assert.doesNotMatch(css, /#000\b|#000000|\bblack\b|rgba\(0,\s*0,\s*0/i, "CSS não deve usar fundo preto");
assert.match(css, /var\(--tinta/);
assert.match(css, /max-width:480px/);

// Exposição global no navegador (script clássico, sem módulo).
const sandbox = {};
sandbox.globalThis = sandbox;
vm.runInNewContext(engineSrc, sandbox);
assert.equal(typeof sandbox.ViaEscalaFaqEngine.respond, "function");

// Se o corpus publicado já existir, ele tem de cumprir o contrato e ser alcançável.
const contentPath = path.join(dir, "faq-content.js");
if (fs.existsSync(contentPath)) {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(contentPath, "utf8"), ctx);
  const data = ctx.window.VIA_ESCALA_FAQ;
  assert.ok(data && Array.isArray(data.cards) && data.cards.length, "VIA_ESCALA_FAQ.cards ausente");
  const sourceIds = new Set((data.sources || []).map((s) => s.id));
  const cardIds = new Set(data.cards.map((c) => c.id));
  assert.equal(cardIds.size, data.cards.length, "ids de card duplicados");
  for (const card of data.cards) {
    assert.ok(typeof card.title === "string" && card.title, `${card.id}: title`);
    assert.ok(typeof card.summary === "string" && card.summary, `${card.id}: summary`);
    assert.ok(Array.isArray(card.aliases), `${card.id}: aliases`);
    assert.match(card.section, /^#[A-Za-z][\w-]*$/, `${card.id}: section`);
    for (const s of card.sources || []) assert.ok(sourceIds.has(s), `${card.id}: fonte ${s} inexistente`);
    for (const r of card.related || []) assert.ok(cardIds.has(r), `${card.id}: related ${r} inexistente`);
    const hit = respond(card.title, data.cards, emptyMemory());
    assert.ok(hit.kind === "match" || hit.kind === "clarify", `${card.id}: título não alcança o card`);
    assert.ok(hit.cards.some((c) => c.id === card.id), `${card.id}: título não alcança o card`);
    assert.equal(respondCard(card.id, data.cards).cards[0].id, card.id);
  }
  const page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  for (const card of data.cards) {
    assert.ok(page.includes('id="'+card.section.slice(1)+'"'), card.id+': âncora ausente');
  }
  for (const [query,id] of [
    ['Como o limiar é calculado?','limiar'],
    ['Por que são 81 vértices?','vertices'],
    ['O que é EVPPI?','informacao'],
    ['O que é entropia?','entropia'],
    ['Como auditar meu julgamento?','auditoria']
  ]) assert.equal(respond(query,data.cards).cards[0]?.id,id,query);
  assert.equal(respond('Qual a previsão do tempo?',data.cards).kind,'fallback');
}

console.log("escala-faq: ok");
