// O FAQ e a leitura contínua compartilham a mesma fonte editorial versionada.
const fs = require('node:fs');
const path = require('node:path');
const corpus = require('../escala-movel-evidencia/faq-content.js');
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sources = new Map(corpus.sources.map(s => [s.id,s]));
const cards = new Set(corpus.cards.map(c => c.id));
if (cards.size !== corpus.cards.length) throw Error('ID de pergunta duplicado');
for (const c of corpus.cards) {
  for (const id of c.related) if (!cards.has(id)) throw Error('Pergunta relacionada ausente: '+id);
  for (const id of c.sources) if (!sources.has(id)) throw Error('Fonte ausente: '+id);
}
const article = c => `<article id="${esc(c.id)}"><p class="status">${esc(c.status)}</p><h2>${esc(c.title)}</h2><p class="summary">${esc(c.summary)}</p>${c.formula?`<pre aria-label="Fórmula">${esc(c.formula)}</pre>`:''}${c.paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}${c.example?`<aside><strong>Exemplo</strong><p>${esc(c.example)}</p></aside>`:''}<p class="sources">Fontes: ${c.sources.map(id=>{const s=sources.get(id);return `<a href="${esc(s.url)}">${esc(s.title)}</a>`;}).join(' · ')}.</p><p><a href="index.html${esc(c.section)}">Ver este cálculo no instrumento</a> · <a href="#indice">Voltar ao índice</a></p></article>`;
const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Entender os cálculos — Escala Móvel de Evidência · VIA</title><meta name="description" content="Derivação do limiar, exemplo numérico, estados e vértices credais, utilidade, valor da informação e entropia: explicação do código da Escala Móvel."><style>
:root{color-scheme:light;font-family:Georgia,serif;color:#0B2E4A;background:#EDF1F5;line-height:1.7}*{box-sizing:border-box}body{margin:0;padding:24px 18px 60px}main{max-width:780px;margin:auto}h1{font-size:clamp(1.8rem,5vw,2.6rem);line-height:1.15}h2{font-size:1.5rem;line-height:1.3}a{color:#0E6E88;text-underline-offset:3px}a:focus-visible{outline:3px solid #19A6C9}article{background:white;border:1px solid #D3DCE5;margin:24px 0;padding:clamp(16px,4vw,30px);scroll-margin-top:16px}pre{font-size:.9rem;background:#EDF1F5;padding:15px;white-space:pre-wrap;overflow-wrap:anywhere}aside{border-left:3px solid #19A6C9;padding:8px 16px}.summary{font-size:1.1rem}.status,.sources,nav,footer{font-family:system-ui,sans-serif;font-size:.86rem}.status{color:#3A5570}li{margin:8px 0}p{overflow-wrap:anywhere}footer{border-top:1px solid #D3DCE5;padding-top:20px}
</style></head><body><main><nav><a href="index.html">← Voltar ao instrumento</a> · <a href="https://iniciativa-via.com/via-hub/">VIA Hub</a></nav><header><p>INICIATIVA VIA · LEITURA DOS CÁLCULOS</p><h1>O que os números dizem — e de que dependem</h1><p>Uma explicação acessível, com as fórmulas e os limites do código. A decisão é examinada em três planos: consequências, incerteza e auditoria do julgamento.</p><p>Fonte editorial: ${esc(corpus.version)}. Os exemplos são sintéticos.</p></header><nav id="indice" aria-label="Perguntas sobre os cálculos"><h2>Perguntas</h2><ol>${corpus.cards.map(c=>`<li><a href="#${esc(c.id)}">${esc(c.title)}</a></li>`).join('')}</ol></nav>${corpus.cards.map(article).join('\n')}<footer><p>Dr Lucas HR — Médico Generalista (FMRP-USP)<br>CRM-SP: 226836 | CRM-MG: 109752<br>Iniciativa VIA — Vida Integrada e Autônoma<br>Ciência e Tecnologia a serviço do Cuidado.</p><p>Texto de apoio ao instrumento exploratório. Coerência matemática, calibração empírica e validação clínica são trabalhos distintos.</p></footer></main></body></html>\n`;
const output = path.join(__dirname,'../escala-movel-evidencia/explicacoes.html');
if (process.argv.includes('--check')) {
  if (!fs.existsSync(output) || fs.readFileSync(output,'utf8')!==html) throw Error('Leitura contínua divergente: node scripts/build-escala-faq.cjs');
} else fs.writeFileSync(output,html);
console.log('ESCALA_FAQ_DOCUMENTO_OK: '+corpus.cards.length+' perguntas');
