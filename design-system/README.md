A Iniciativa VIA (Vida Integrada e Autônoma) transforma evidência em decisão e método em ferramenta: raciocínio clínico auditável, educação médica, regulação, saúde pública e tecnologia, com responsabilidade humana no centro. A identidade é a de uma instituição clínica séria que publica o próprio código: navy profundo, ciano e verde como sinais, texto em português claro e nada de enfeite.

## Voz e texto

- Escreva em português do Brasil, na primeira pessoa do plural institucional ou impessoal. Trate o leitor por "você" só em trilhas educativas.
- Frase curta, verbo concreto, termo técnico quando é o termo certo. Exemplos reais do hub: "Ciência e Tecnologia a serviço do Cuidado." · "Conhecer os módulos" · "Construído como parte do próprio portfólio."
- Caixa de frase em títulos e botões. Caixa-alta só em `t-micro` (kickers, badges, rótulos), sempre com tracking.
- Sem emoji. Setas tipográficas (↗, ↔) só para indicar link externo ou ponte entre módulos.
- Credenciais clínicas aparecem completas e iguais em toda parte: "Médico Generalista (FMRP-USP)", CRM com estado.
- Afirmação sobre norma, dado clínico ou saldo de recurso leva rótulo epistêmico (`EpistemicLabel`); veja a seção Modo operacional.

## Cor

- Chão: `paper` para a página, `wash` para faixas alternadas, `wash-blue` para painéis. Texto corrido em `ink`; apoio em `muted`; títulos em `heading`.
- Navy é a marca. `navy-900` é a cor-assinatura (theme-color do site); `navy-950` é o herói e o botão `light`; `navy-990` é o rodapé. Sobre qualquer navy, o texto é `on-navy` e o kicker é `ice-100`.
- `teal-500` e `green-500` são sinais, não texto: brilham no herói, marcam o traço do eyebrow e os pontos de status. No fundo claro ficam abaixo de 3:1; como texto, só sobre navy (`teal-500` dá 5,1:1 em `navy-950`) ou no tema escuro.
- Links no claro em `navy-700`; no escuro em `teal-500`.
- Tintas `teal-100` e `green-100` só como fundo de bloco de nota ou de confirmação, com `ink` por cima.
- O herói do hub é um campo `navy-950` com dois brilhos radiais (ciano a 34% no alto à direita, verde a 14% embaixo). É o único lugar com gradiente.
- Tema escuro: o hub define só o escuro do botão de tema (`#10283d`, `#edf4f8`) e o theme-color `#081A2B`. As superfícies escuras deste sistema partem desses três valores; a escala navy, `teal-500` e `green-500` não mudam.

## Tipografia

- Uma família de texto: Inter (`--font-sans`), pesos 400, 760 e 800. O hub declara Inter sem carregá-la; carregue do Google Fonts (`Inter:wght@400;600;760;800`), como faz `components/bundle.css`.
- Georgia itálico (`display-serif`) entra só dentro do título do herói, numa palavra ou duas, em `ice-100`. Ex.: "Evidência vira *cuidado*".
- Títulos pesados (760) com tracking negativo: `display-lg` −0.065em, `display-md` −0.05em. Corpo `t-base` com entrelinha 1.68, até 65 caracteres por linha.
- Os tamanhos `display-*` e `t-3xl` são `clamp()` no hub; os valores aqui são o teto. Ao reproduzir, use os mínimos da nota de cada estilo.

## Forma, espaço e profundidade

- O gesto próprio da VIA é o recorte-folha: cantos alternados, um aberto e um fechado. Na marca, `radius-leaf-open`/`radius-leaf-tight` (12/4); nos painéis, 4/24, 4/28 ou 4/36. Use-o em painéis de destaque e cartões de decisão. Cartão comum leva `radius-md`; botão e badge, `radius-pill`.
- Espaço em base 4 (`s-1` a `s-28`). Seção abre com `s-28` (112px) vertical; o conteúdo cabe em `shell` (1180px) com 24px de cada lado.
- Sombra navy translúcida, nunca preta, no claro: `shadow-card` em repouso, `shadow-panel` em destaque. Bordas de 1px em `line`.
- Foco: contorno de 3px em `focus` com 3px de afastamento; sobre navy, `teal-500`. O hub usa ciano a 55% de opacidade em toda parte, que fica abaixo de 3:1 no fundo branco; aqui o anel muda de cor conforme o chão para passar de 3:1 nos dois.
- Movimento: hover sobe o botão 2px em 180ms. Com `prefers-reduced-motion`, nada se move.

## Marca e imagem

- `BrandMark` é a marca da Iniciativa no site: tipográfica, recriada em CSS a partir do hub.
- Existe também um selo circular ("VIA" em navy dentro de um anel `teal-500` → `green-500`), ainda sem arquivo limpo. O arquivo limpo é LACUNA: não recrie o selo; use `BrandMark` até o original chegar.
- `assets/Logos/selo-la31.png` é o selo pessoal do fundador (monograma caligráfico verde), não a marca da Iniciativa. Use só em assinatura de autoria.
- Ícones: o hub não tem biblioteca de ícones. Use caracteres tipográficos (☾ ☀︎ ↗ ↔) e as formas dos componentes; não importe um set genérico sem decisão registrada.
- Fotografia: só o retrato do fundador, na página Sobre. Nada de banco de imagens.

## Componentes

`BrandMark`, `Button` (`primary`, `secondary`, `light`), `Eyebrow` e `StatusBadge` vêm do via-hub. `EpistemicLabel` e `CostLevel` são acréscimos: dão forma visual ao modo operacional da VIA (rótulos epistêmicos e níveis de custo) para painéis, relatórios e artefatos dos agentes.


---

## Consuming this system

Every path named below is relative to this `design-system/` folder: read `api/tokens.md`.

`components/bundle.js` defines `window.VIA` (8 components); `components/bundle.css` is its stylesheet; `tokens.css` is every token as a CSS variable plus `@font-face` for the fonts. `components/bundle.css` reads its variables from `tokens.css`. The bundle needs react 18.3.1 (`window.React`) and react-dom 18.3.1 (`window.ReactDOM`), loaded before it; both are in `components/lib/` (MIT license beside them). Build any UI by mounting these components; never hand-build a control or draw an icon the system provides.

- **Standalone page:** link `tokens.css` and `components/bundle.css` as two stylesheets, as the previews in `components/*/preview.html` do; if you inline them in one `<style>`, put the `@import` line of `components/bundle.css` first, before the token rules, or the browser drops it and Inter does not load. Then the library files and `components/bundle.js` as classic scripts (a file containing `</style`, `</script` or `<!--` breaks an inline element: write the sequence `<\/style`, `<\/script` or `\x3C!--` in your copy, or load that file by URL).
- **Design canvas:** bring `tokens.css`, `components/bundle.css`, `components/bundle.js` and `components/index.d.ts` (for the editor’s props panel) onto the canvas in full, as the canvas type’s design-system components reference says (a server-side copy first where it offers one); in each artboard that uses this system, right after the `support.js` line, load `tokens.css` first, then the stylesheet, then the script; skip the library files (the artboard supplies React); mount with `<x-import component-from-global-scope="VIA.<Comp>" …>`.
- **Slides deck, or any surface that cannot run the bundle:** tokens only — the values are on `api/tokens.md`; the deck takes `tokens.json` by file path for its colour pickers.

**Read, per thing:** a component’s props, parts and examples: `api/components/<Comp>.md`; token values: `api/tokens.md`; stored assets and their paths: `api/assets/<Group>.md`. After this README, fetch the cards and fonts you need in ONE message as parallel calls — none depends on another.

**Two rules.** Before you use a thing — a component, a token group, an icon, an asset — read its card from the index below; a value you did not read from a card is a guess. `tokens.json`, `manifest.json` and `components/index.d.ts` are sources for tools: hand them over. `components/<Comp>/README.md` and `assets/<Group>/README.md` are the long-form second read a card links to.

## Index (generated — do not edit)

**Tokens**

- `api/tokens.md` — Every token: surface, text, fill, palette, type, spacing, radius, shadow, layout. (11.9k)

**Icons and assets**

- `api/assets/Logos.md` — 1 file, by asset id. (1.3k)

**Guidelines** (the rest of this brand book, a file each)

- `modo-operacional.md`

**Components** (`api/components/<Comp>.md`, 8)

- **Marca**: `BrandMark` — A assinatura da Iniciativa VIA: o V num quadro de cantos alternados (12px/4px) cruzado por dois fios, ao lado de VIA e "Vida Integrada e Autônoma"
- **Ações**: `Button` — Botão em pílula, 50px de altura, rótulo em 12,5px peso 800: o mesmo do herói e das parcerias do via-hub
- **Texto**: `Eyebrow` — Kicker em caixa-alta de 11px, tracking 0.15em, precedido por um traço verde de 26×2px
- **Status**: `StatusBadge` — Pílula de contorno com ponto de 6px que diz o estado de um módulo do portfólio: No ar, Beta ou Reservado
- **Modo operacional**: `EpistemicLabel` — O rótulo que diz de onde vem uma afirmação: Verificado, Inferido, Proposto, Executado ou Lacuna. É o primeiro componente da VIA que nasce do modo operacional,… · `CostLevel` — O cartão de orçamento antes de gastar: nível 0 a 3, um medidor de quatro degraus e a conduta que o nível exige
- **Bastidores**: `Destaque` — O grifo dos bastidores: marca um trecho já publicado com uma das quatro camadas de leitura do autor · `GuiaDeLeitura` — A legenda dos bastidores: o que cada grifo significa, com número e forma de cada camada
