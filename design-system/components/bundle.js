/* @ds-bundle: {"format":4,"namespace":"VIA","components":[{"name":"BrandMark"},{"name":"Button"},{"name":"Eyebrow"},{"name":"StatusBadge"},{"name":"EpistemicLabel"},{"name":"CostLevel"},{"name":"Destaque"},{"name":"GuiaDeLeitura"}]} */
(function () {
  var React = window.React;
  var h = React.createElement;
  function cx() { return Array.prototype.filter.call(arguments, Boolean).join(' '); }
  function omit(p, keys) { var o = {}; for (var k in p) if (keys.indexOf(k) < 0) o[k] = p[k]; return o; }

  function BrandMark(p) {
    var tagline = p.tagline !== false;
    return h('span', { className: cx('via-brand', p.onNavy && 'via-on-navy', p.className) },
      h('span', { className: 'via-brand-mark', 'aria-hidden': 'true' }, h('span', null, 'V')),
      h('span', { className: 'via-brand-copy' },
        h('strong', null, 'VIA'),
        tagline ? h('small', null, 'Vida Integrada e Autônoma') : null));
  }

  function Button(p) {
    var variant = p.variant || 'light';
    var cls = cx('via-btn', 'via-btn-' + variant, p.className);
    var rest = omit(p, ['variant', 'className', 'children']);
    return p.href != null ? h('a', Object.assign({}, rest, { className: cls }), p.children)
                  : h('button', Object.assign({ type: 'button' }, rest, { className: cls }), p.children);
  }

  function Eyebrow(p) {
    return h('p', { className: cx('via-eyebrow', p.onNavy && 'via-on-navy', p.className) },
      h('span', { className: 'via-eyebrow-rule', 'aria-hidden': 'true' }), p.children);
  }

  var STATUS = { live: 'No ar', beta: 'Beta', reserved: 'Reservado' };
  function StatusBadge(p) {
    var s = p.status || 'live';
    return h('span', { className: cx('via-status', 'is-' + s, p.className) }, p.children != null ? p.children : STATUS[s]);
  }

  var KINDS = {
    verificado: 'Verificado', inferido: 'Inferido', proposto: 'Proposto',
    executado: 'Executado', lacuna: 'Lacuna'
  };
  function EpistemicLabel(p) {
    var k = KINDS[p.kind] ? p.kind : 'proposto';
    return h('span', { className: cx('via-epi', 'is-' + k, p.className) },
      h('span', { className: 'via-epi-mark', 'aria-hidden': 'true' }),
      h('span', { className: 'via-epi-word' }, KINDS[k]),
      p.children != null ? h('span', { className: 'via-epi-note' }, p.children) : null);
  }

  var LEVELS = [
    'Leitura e resposta direta',
    'Várias etapas no que já está pago',
    'Crédito pago por uso ou consumo alto',
    'Dinheiro novo ou ato irreversível'
  ];
  var CONDUTA = ['Executa', 'Plano em uma linha e executa', 'Plano, estimativa e botão', 'HUMAN_GATE: prepara e para na porta'];
  function CostLevel(p) {
    var lv = Math.max(0, Math.min(3, p.level | 0));
    var segs = [];
    for (var i = 0; i <= 3; i++) {
      segs.push(h('span', { key: i, className: cx('via-cost-seg', i <= lv && 'is-on', i === 3 && 'is-gate') }));
    }
    return h('div', { className: cx('via-cost', lv === 3 && 'is-gate', p.className), role: 'group', 'aria-label': 'Nível de custo ' + lv },
      h('div', { className: 'via-cost-head' },
        h('span', { className: 'via-cost-num' }, 'Nível ' + lv),
        h('span', { className: 'via-cost-meter', 'aria-hidden': 'true' }, segs)),
      h('p', { className: 'via-cost-what' }, p.label || LEVELS[lv]),
      h('p', { className: 'via-cost-do' }, CONDUTA[lv]));
  }

  var CAMADAS = [
    { id: 'formal', n: '01', nome: 'Fundamento formal' },
    { id: 'clinica', n: '02', nome: 'Intuição clínica' },
    { id: 'governanca', n: '03', nome: 'Base e governança' },
    { id: 'etica', n: '04', nome: 'Fronteira ética' }
  ];
  function camada(id) { for (var i = 0; i < CAMADAS.length; i++) if (CAMADAS[i].id === id) return CAMADAS[i]; return CAMADAS[0]; }

  function Destaque(p) {
    var c = camada(p.tipo);
    return h('mark', { className: cx('via-dest', 'is-' + c.id, p.className), title: c.n + ' · ' + c.nome },
      p.children,
      p.numero ? h('sup', { className: 'via-dest-n' }, c.n) : null);
  }

  function GuiaDeLeitura(p) {
    var nomes = p.nomes || {};
    return h('div', { className: cx('via-guia', p.className) },
      h('span', { className: 'via-guia-titulo' }, p.titulo || 'Bastidores · guia de leitura'),
      h('span', { className: 'via-guia-lista', role: 'list', 'aria-label': p.titulo || 'Bastidores: guia de leitura' }, CAMADAS.map(function (c) {
        return h('span', { key: c.id, className: 'via-guia-item', role: 'listitem' },
          h('span', { className: 'via-guia-n' }, c.n),
          h('mark', { className: 'via-dest is-' + c.id }, nomes[c.id] || c.nome));
      })));
  }

  window.VIA = Object.assign(window.VIA || {}, {
    BrandMark: BrandMark, Button: Button, Eyebrow: Eyebrow, StatusBadge: StatusBadge,
    EpistemicLabel: EpistemicLabel, CostLevel: CostLevel, Destaque: Destaque, GuiaDeLeitura: GuiaDeLeitura
  });
})();
