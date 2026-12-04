/*
 * Widget flutuante do FAQ da Escala Móvel de Evidência.
 *
 * Depende de window.VIA_ESCALA_FAQ (faq-content.js) e window.ViaEscalaFaqEngine
 * (faq-engine.js). Sem rede, sem armazenamento, sem telemetria: a memória da
 * conversa vive apenas nesta aba, em variável local. Todo conteúdo do corpus e
 * toda pergunta do leitor entram no DOM por textContent.
 *
 * Se o corpus ou o motor não carregarem, ou se o navegador não suportar
 * <dialog>.showModal(), o botão vira link para explicacoes.html.
 */
(function () {
  "use strict";

  var FALLBACK_HREF = "explicacoes.html";
  var LAUNCHER_LABEL = "FAQ · Entender os cálculos";
  var MAX_ENTRIES = 24;

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) {
      for (var key in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, key)) continue;
        if (key === "className") node.className = attrs[key];
        else node.setAttribute(key, attrs[key]);
      }
    }
    if (text != null) node.textContent = String(text);
    return node;
  }

  function safeUrl(url) {
    if (typeof url !== "string") return null;
    var trimmed = url.trim();
    if (/^https:\/\//i.test(trimmed) || /^http:\/\//i.test(trimmed)) return trimmed;
    if (/^(\.{0,2}\/)?[a-z0-9][a-z0-9._\/-]*(#[a-z0-9_-]+)?$/i.test(trimmed)) return trimmed;
    return null;
  }

  function safeSection(section) {
    return typeof section === "string" && /^#[A-Za-z][\w-]*$/.test(section) ? section : null;
  }

  function strings(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (item) { return typeof item === "string" && item.trim() !== ""; });
  }

  function renderFallbackLink() {
    if (document.getElementById("faq-launcher")) return;
    var link = el("a", { id: "faq-launcher", className: "faq-launcher", href: FALLBACK_HREF }, LAUNCHER_LABEL);
    document.body.appendChild(link);
  }

  function init() {
    if (!document.body || document.getElementById("faq-launcher")) return;

    var data = window.VIA_ESCALA_FAQ;
    var engine = window.ViaEscalaFaqEngine;
    var cards = data && Array.isArray(data.cards) ? data.cards.filter(function (c) {
      return c && typeof c.id === "string" && typeof c.title === "string";
    }) : [];
    var probe = document.createElement("dialog");

    if (!engine || typeof engine.respond !== "function" || !cards.length || typeof probe.showModal !== "function") {
      renderFallbackLink();
      return;
    }

    var sources = Object.create(null);
    (Array.isArray(data.sources) ? data.sources : []).forEach(function (s) {
      if (s && typeof s.id === "string") sources[s.id] = s;
    });

    var memory = engine.emptyMemory ? engine.emptyMemory() : { lastId: null };
    var restoreFocus = null;

    // ---- estrutura ----
    var launcher = el("button", {
      id: "faq-launcher",
      className: "faq-launcher",
      type: "button",
      "aria-haspopup": "dialog",
      "aria-controls": "faq-dialog"
    }, LAUNCHER_LABEL);

    var dialog = el("dialog", { id: "faq-dialog", className: "faq-dialog", "aria-labelledby": "faq-title", "aria-describedby": "faq-desc" });
    var head = el("div", { className: "faq-head" });
    var title = el("h2", { id: "faq-title", className: "faq-title" }, "Entender os cálculos");
    var close = el("button", { id: "faq-close", className: "faq-close", type: "button", "aria-label": "Fechar FAQ" }, "Fechar");
    head.appendChild(title);
    head.appendChild(close);

    var desc = el("p", { id: "faq-desc", className: "faq-desc" },
      "Respostas fixas, escritas a partir do conteúdo desta página. Sem IA e sem envio de dados: a pergunta não sai do seu navegador.");

    var log = el("div", { id: "faq-log", className: "faq-log", role: "log", "aria-live": "polite", "aria-relevant": "additions" });

    var form = el("form", { id: "faq-form", className: "faq-form", autocomplete: "off" });
    var label = el("label", { for: "faq-input", className: "faq-label" }, "Sua pergunta");
    var row = el("div", { className: "faq-row" });
    var input = el("input", {
      id: "faq-input",
      className: "faq-input",
      type: "text",
      name: "pergunta",
      maxlength: "300",
      enterkeyhint: "send",
      placeholder: "Ex.: como o limiar é calculado?"
    });
    var send = el("button", { id: "faq-send", className: "faq-send", type: "submit" }, "Perguntar");
    row.appendChild(input);
    row.appendChild(send);
    form.appendChild(label);
    form.appendChild(row);

    var topics = el("details", { id: "faq-topics", className: "faq-topics" });
    topics.appendChild(el("summary", null, "Todos os temas (" + cards.length + ")"));
    var topicList = el("ul", { className: "faq-chips", role: "list" });
    cards.forEach(function (card) {
      var li = el("li");
      li.appendChild(chip(card));
      topicList.appendChild(li);
    });
    topics.appendChild(topicList);

    var foot = el("p", { className: "faq-foot" });
    foot.appendChild(document.createTextNode("Texto integral: "));
    foot.appendChild(el("a", { href: FALLBACK_HREF }, "explicações dos cálculos"));
    foot.appendChild(document.createTextNode("."));

    // O painel interno ocupa toda a caixa; assim só o backdrop tem o próprio <dialog> como alvo.
    var panel = el("div", { className: "faq-panel" });
    [head, desc, log, form, topics, foot].forEach(function (part) { panel.appendChild(part); });
    dialog.appendChild(panel);

    document.body.appendChild(launcher);
    document.body.appendChild(dialog);

    // ---- comportamento ----
    function open() {
      if (dialog.open) return;
      restoreFocus = document.activeElement instanceof HTMLElement ? document.activeElement : launcher;
      if (!log.childElementCount) show(engine.respond("", cards, memory), null);
      dialog.showModal();
      launcher.setAttribute("aria-expanded", "true");
      input.focus();
    }

    function shut() {
      if (dialog.open) dialog.close();
    }

    dialog.addEventListener("close", function () {
      launcher.setAttribute("aria-expanded", "false");
      var target = restoreFocus && document.contains(restoreFocus) ? restoreFocus : launcher;
      restoreFocus = null;
      try { target.focus(); } catch (e) { /* elemento não focável */ }
    });

    // Clique no fundo (fora da caixa) fecha.
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) shut();
    });

    launcher.setAttribute("aria-expanded", "false");
    launcher.addEventListener("click", open);
    close.addEventListener("click", shut);

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var question = input.value.trim();
      if (!question) { input.focus(); return; }
      input.value = "";
      show(engine.respond(question, cards, memory), question);
    });

    function pick(id) {
      var card = null;
      for (var i = 0; i < cards.length; i++) if (cards[i].id === id) card = cards[i];
      var result = typeof engine.respondCard === "function" ? engine.respondCard(id, cards) : engine.respond(card ? card.title : "", cards, memory);
      show(result, card ? card.title : null);
    }

    function chip(card) {
      var b = el("button", { type: "button", className: "faq-chip", "data-faq-id": card.id }, card.title);
      b.addEventListener("click", function () { pick(card.id); });
      return b;
    }

    function chipList(list) {
      var ul = el("ul", { className: "faq-chips", role: "list" });
      list.forEach(function (card) {
        if (!card) return;
        var li = el("li");
        li.appendChild(chip(card));
        ul.appendChild(li);
      });
      return ul;
    }

    function byIds(ids) {
      return strings(ids).map(function (id) {
        for (var i = 0; i < cards.length; i++) if (cards[i].id === id) return cards[i];
        return null;
      }).filter(Boolean);
    }

    function renderCard(card) {
      var art = el("article", { className: "faq-card" });
      var top = el("div", { className: "faq-card-head" });
      top.appendChild(el("h3", { className: "faq-card-title" }, card.title));
      if (typeof card.status === "string" && card.status.trim()) {
        top.appendChild(el("span", { className: "faq-status" }, card.status));
      }
      art.appendChild(top);
      if (typeof card.summary === "string") art.appendChild(el("p", { className: "faq-summary" }, card.summary));

      var paragraphs = strings(card.paragraphs);
      var formula = typeof card.formula === "string" && card.formula.trim() ? card.formula : null;
      var example = typeof card.example === "string" && card.example.trim() ? card.example : null;
      if (paragraphs.length || formula || example) {
        var more = el("details", { className: "faq-more" });
        more.appendChild(el("summary", null, "Explicação completa"));
        paragraphs.forEach(function (p) { more.appendChild(el("p", null, p)); });
        if (formula) {
          var f = el("div", { className: "faq-formula" });
          f.appendChild(el("span", { className: "faq-kicker" }, "Fórmula"));
          f.appendChild(el("code", null, formula));
          more.appendChild(f);
        }
        if (example) {
          var x = el("div", { className: "faq-example" });
          x.appendChild(el("span", { className: "faq-kicker" }, "Exemplo"));
          x.appendChild(el("p", null, example));
          more.appendChild(x);
        }
        art.appendChild(more);
      }

      var refs = strings(card.sources).map(function (id) { return sources[id]; }).filter(Boolean);
      var section = safeSection(card.section);
      if (refs.length || section) {
        var meta = el("div", { className: "faq-meta" });
        if (refs.length) {
          meta.appendChild(el("span", { className: "faq-kicker" }, "Fontes"));
          var ul = el("ul", { className: "faq-sources" });
          refs.forEach(function (s) {
            var li = el("li");
            var href = safeUrl(s.url);
            var name = typeof s.title === "string" && s.title ? s.title : s.id;
            if (href) {
              var external = /^https?:/i.test(href);
              li.appendChild(el("a", external ? { href: href, target: "_blank", rel: "noopener noreferrer" } : { href: href }, name));
            } else {
              li.textContent = name;
            }
            ul.appendChild(li);
          });
          meta.appendChild(ul);
        }
        if (section) {
          var go = el("a", { className: "faq-section-link", href: section }, "Ver na página");
          go.addEventListener("click", function () {
            // Fecha antes de navegar: o modal tornaria a página inerte.
            restoreFocus = null;
            shut();
          });
          meta.appendChild(go);
        }
        art.appendChild(meta);
      }

      var related = byIds(card.related);
      if (related.length) {
        var rel = el("div", { className: "faq-related" });
        rel.appendChild(el("span", { className: "faq-kicker" }, "Relacionados"));
        rel.appendChild(chipList(related));
        art.appendChild(rel);
      }
      return art;
    }

    function show(result, question) {
      if (!result || typeof result !== "object") return;
      if (result.memory && typeof result.memory === "object") memory = { lastId: typeof result.memory.lastId === "string" ? result.memory.lastId : null };

      var entry = el("div", { className: "faq-entry" });
      if (question) entry.appendChild(el("p", { className: "faq-question" }, question));
      var answer = el("div", { className: "faq-answer faq-" + (result.kind || "fallback") });
      var list = Array.isArray(result.cards) ? result.cards : [];

      if (result.kind === "match" && list.length) {
        list.forEach(function (card) { answer.appendChild(renderCard(card)); });
      } else if (result.kind === "clarify" && list.length) {
        answer.appendChild(el("p", null, "Sua pergunta toca mais de um tema. Qual deles?"));
        answer.appendChild(chipList(list));
      } else if (result.kind === "greeting") {
        answer.appendChild(el("p", null, "Pergunte sobre os cálculos da escala com suas palavras ou escolha um tema."));
        answer.appendChild(chipList(cards));
      } else {
        answer.appendChild(el("p", null, "Esta pergunta não está coberta por este FAQ. Reformule com outros termos, escolha um dos temas abaixo ou consulte as explicações completas."));
        var link = el("p");
        link.appendChild(el("a", { href: FALLBACK_HREF }, "Abrir explicações dos cálculos"));
        answer.appendChild(link);
        answer.appendChild(chipList(cards));
      }

      entry.appendChild(answer);
      log.appendChild(entry);
      while (log.childElementCount > MAX_ENTRIES) log.removeChild(log.firstElementChild);
      if (typeof entry.scrollIntoView === "function") entry.scrollIntoView({ block: "start" });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
