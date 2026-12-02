/*
 * Motor local do FAQ da Escala Móvel de Evidência.
 *
 * Arquitetura adaptada de capex-ia-o-esbanjamento (site/src/lib/faq-bot.ts):
 * normalização, pontuação por aliases, memória curta, pedido de escolha em
 * caso de ambiguidade e resposta explícita de "não coberto".
 *
 * Regras: sem rede, sem APIs, sem LLM, sem armazenamento, sem telemetria.
 * O motor só devolve cards existentes no corpus recebido; nunca compõe texto.
 *
 * Contrato:
 *   respond(query, cards, memory = { lastId: null })
 *     => { kind: "match" | "clarify" | "fallback" | "greeting", cards: [card], memory }
 *   respondCard(id, cards) => mesma forma, para cliques em temas/relacionados.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  if (root) root.ViaEscalaFaqEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : this, function () {
  "use strict";

  var MAX_QUERY = 300;
  var MIN_SCORE = 3;
  var CLOSE_RATIO = 0.85;
  var MAX_CLARIFY = 3;

  var STOP = toSet(
    ("a o as os um uma uns umas de da do das dos e ou em no na nos nas por pela pelo pelas pelos " +
      "para pra pro com sem que qual quais quem como onde quando porque por que se nao sim " +
      "eu voce voces me mim meu minha isso isto esse essa este esta aquele aquela ele ela eles elas " +
      "ao aos sobre entre ja mais menos muito pouco ser e sao foi esta estao tem ter ha " +
      "significa quer dizer explica explique explicar o que e entender entendo saber sei " +
      "favor gostaria queria poderia pode podem")
      .split(" ")
  );

  var GREETING = /^(oi+|ola|ola+|opa|bom dia|boa tarde|boa noite|hello|hi|e ai|ajuda|help|menu|inicio|temas|topicos|lista|o que voce sabe|o que voce responde|quais temas|quais os temas|sobre o que voce fala)( (tudo bem|por favor|pf))?$/;

  var FOLLOW_UP = /(^| )(explique melhor|explica melhor|explicar melhor|melhor explicado|mais detalhes?|detalha|detalhe|detalhar|aprofunda|aprofunde|aprofundar|nao entendi|nao ficou claro|como assim|continua|continue|mais sobre isso|fala mais|me conta mais|e dai|de novo|repete|repita|outra vez|exemplo|um exemplo|da um exemplo|isso ai|sobre isso)( |$)/;

  function toSet(list) {
    var set = Object.create(null);
    for (var i = 0; i < list.length; i++) if (list[i]) set[list[i]] = true;
    return set;
  }

  function normalize(raw) {
    if (typeof raw !== "string") return "";
    var text = raw.slice(0, MAX_QUERY);
    if (typeof text.normalize === "function") text = text.normalize("NFD");
    return text
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[ºª°]/g, " ")
      .replace(/(\d),(\d)/g, "$1.$2")
      .replace(/[^a-z0-9.%\s]+/g, " ")
      .replace(/(^|\s)\.+|\.+(?=\s|$)/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function tokensOf(text) {
    var out = [];
    var parts = text.split(" ");
    for (var i = 0; i < parts.length; i++) {
      var t = parts[i];
      if (t && !STOP[t]) out.push(t);
    }
    return out;
  }

  // Frase inteira, com fronteira de palavra: "nnt" não casa dentro de "nntx".
  function hasPhrase(padded, phrase) {
    return padded.indexOf(" " + phrase + " ") !== -1;
  }

  function isValidCard(card) {
    return !!card && typeof card === "object" && typeof card.id === "string" && card.id !== "" && typeof card.title === "string";
  }

  function validCards(cards) {
    if (!Array.isArray(cards)) return [];
    var out = [];
    for (var i = 0; i < cards.length; i++) if (isValidCard(cards[i])) out.push(cards[i]);
    return out;
  }

  function findCard(cards, id) {
    if (typeof id !== "string") return null;
    for (var i = 0; i < cards.length; i++) if (cards[i].id === id) return cards[i];
    return null;
  }

  function relatedOf(card) {
    return Array.isArray(card.related) ? card.related : [];
  }

  function areRelated(a, b) {
    return relatedOf(a).indexOf(b.id) !== -1 || relatedOf(b).indexOf(a.id) !== -1;
  }

  function scoreCard(card, padded, tokenSet) {
    var score = 0;
    var terms = [card.title].concat(Array.isArray(card.aliases) ? card.aliases : []);
    var seen = Object.create(null);
    for (var i = 0; i < terms.length; i++) {
      var term = normalize(String(terms[i] == null ? "" : terms[i]));
      if (!term || seen[term]) continue;
      seen[term] = true;
      var parts = tokensOf(term);
      if (!parts.length) continue;
      if (hasPhrase(padded, term)) {
        // Frases longas são mais específicas que palavras soltas.
        score += parts.length > 1 ? 5 : 3;
        continue;
      }
      if (parts.length > 1) {
        var all = true;
        for (var j = 0; j < parts.length; j++) if (!tokenSet[parts[j]]) { all = false; break; }
        if (all) score += 3;
      }
    }
    return score;
  }

  function ranked(cards, padded, tokenSet) {
    var rows = [];
    for (var i = 0; i < cards.length; i++) {
      rows.push({ card: cards[i], score: scoreCard(cards[i], padded, tokenSet), order: i });
    }
    rows.sort(function (a, b) { return b.score - a.score || a.order - b.order; });
    return rows;
  }

  function lastIdOf(memory) {
    return memory && typeof memory.lastId === "string" ? memory.lastId : null;
  }

  function reply(kind, cards, lastId) {
    return { kind: kind, cards: cards, memory: { lastId: lastId } };
  }

  function respond(query, cards, memory) {
    var list = validCards(cards);
    var lastId = lastIdOf(memory);
    if (lastId && !findCard(list, lastId)) lastId = null;

    var text = normalize(query);
    if (!text || GREETING.test(text)) return reply("greeting", [], lastId);

    var padded = " " + text + " ";
    var tokens = tokensOf(text);
    var tokenSet = toSet(tokens);
    var followUp = FOLLOW_UP.test(text);
    var rows = ranked(list, padded, tokenSet);
    var top = rows[0];

    if (!top || top.score < MIN_SCORE) {
      // "explique melhor" sem tema novo mantém o último card.
      if (followUp && lastId) return reply("match", [findCard(list, lastId)], lastId);
      return reply("fallback", [], lastId);
    }

    var close = [top];
    for (var i = 1; i < rows.length && close.length < MAX_CLARIFY; i++) {
      var row = rows[i];
      if (row.score < MIN_SCORE || row.score < top.score * CLOSE_RATIO) break;
      if (areRelated(top.card, row.card)) continue;
      close.push(row);
    }

    if (close.length > 1) {
      // Seguimento com empate: o tema já em conversa desempata.
      if (followUp && lastId) {
        for (var k = 0; k < close.length; k++) {
          if (close[k].card.id === lastId) return reply("match", [close[k].card], lastId);
        }
      }
      return reply("clarify", close.map(function (r) { return r.card; }), lastId);
    }

    return reply("match", [top.card], top.card.id);
  }

  function respondCard(id, cards) {
    var list = validCards(cards);
    var card = findCard(list, id);
    if (!card) return reply("fallback", [], null);
    return reply("match", [card], card.id);
  }

  function emptyMemory() {
    return { lastId: null };
  }

  return {
    normalize: normalize,
    respond: respond,
    respondCard: respondCard,
    emptyMemory: emptyMemory
  };
});
