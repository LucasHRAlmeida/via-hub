import json, sys, os

OUT = sys.argv[1]  # .../via-ds/project

C = lambda n, l, d, u: {"name": n, "value": {"light": l, "dark": d} if d else l, "usage": u}

colors = [
    # Escala institucional (via-hub/styles.css :root), igual nos dois temas
    C("navy-950", "#062a47", None, "Navy mais profundo: fundo do herói, botão `light`, títulos de painel no claro. Texto `on-navy` sobre ele dá 14,7:1."),
    C("navy-900", "#0c3e67", None, "Cor-assinatura da VIA (theme-color do hub). Faixas institucionais, contorno da marca, marcador VERIFICADO no claro."),
    C("navy-800", "#12527f", None, "Degrau intermediário da escala navy: hover de superfícies navy, gráficos."),
    C("navy-700", "#196793", None, "Navy aberto: links e detalhes sobre `paper`/`wash` (6,2:1 no branco). No escuro cai para 2,9:1: troque por `teal-500`. Marcador INFERIDO no claro."),
    C("navy-990", "#051f34", None, "Rodapé institucional (`aside` do hub). Fundo mais escuro da marca; recebe `on-navy` em 70%."),
    C("teal-500", "#19a6c9", None, "Acento ciano: kickers e números sobre navy, brilho radial do herói, anel de foco. Sobre `paper` claro fica em 2,9:1: não use como texto no fundo claro (5,1:1 em `navy-950`). No escuro, é a cor de link."),
    C("teal-100", "#dff5fa", "#0f3a4a", "Tinta ciano de fundo para destaque calmo (blocos de nota). No escuro vira um petróleo fundo."),
    C("green-500", "#2eaf53", None, "Verde VIA: traço do eyebrow, ponto de status `live`, brilho do herói. Marca, não texto: 2,8:1 no branco."),
    C("green-100", "#e6f6ea", "#12341f", "Tinta verde de fundo para confirmações e blocos de êxito."),
    C("amber-500", "#d89a2b", None, "Âmbar do status `beta` (ponto). Só como marca de 6px, nunca texto."),
    C("ice-100", "#c9edf5", None, "Texto do eyebrow e do itálico Georgia sobre navy (11,8:1 em `navy-950`)."),
    C("on-navy", "#ffffff", None, "Texto e preenchimento sobre superfícies navy, em qualquer tema (o hub usa `--paper`, que é branco só no claro)."),
    # Superfícies e texto
    C("paper", "#ffffff", "#081a2b", "Fundo da página. Escuro = theme-color escuro do hub (#081A2B)."),
    C("wash", "#f3f7f9", "#0d2235", "Faixa alternada de seção sobre `paper`."),
    C("wash-blue", "#edf5f8", "#10283d", "Fundo de painel e controle. Escuro = fundo do botão de tema do hub (#10283d)."),
    C("line", "#d7e1e8", "#23405a", "Fio de 1px entre blocos e contorno de badge."),
    C("line-strong", "#b8c8d3", "#3a5a74", "Contorno de controle e divisória visível. Fica em 1,7:1 (claro) e 2,4:1 (escuro) sobre `paper`, valor do hub mantido: todo controle contornado por ele leva texto próprio."),
    C("ink", "#122331", "#edf4f8", "Texto corrido em `paper`, `wash` e `wash-blue` (16,0:1 claro; 15,8:1 escuro)."),
    C("muted", "#526879", "#a3b8c7", "Texto de apoio, metadados e rótulo de badge em `paper`/`wash`."),
    C("heading", "{navy-950}", "{ink}", "Títulos e títulos de painel. No claro é navy-950; no escuro segue `ink`."),
    C("focus", "{navy-700}", "{teal-500}", "Anel de foco de 3px sobre `paper`/`wash` (6,2:1 claro; 6,2:1 escuro). Sobre navy use `teal-500` (5,1:1)."),
    # Acréscimos do modo operacional (não existem no hub)
    C("mark-verificado", "{navy-900}", "#8dd9e9", "Acréscimo. Marca do rótulo VERIFICADO (disco cheio)."),
    C("mark-executado", "#1d7a3c", "#5fd384", "Acréscimo. Marca do rótulo EXECUTADO (quadrado cheio). Verde escurecido para passar de 3:1 no branco (dá 5,4:1)."),
    C("mark-inferido", "{navy-700}", "{teal-500}", "Acréscimo. Marca do rótulo INFERIDO (meio disco)."),
    C("mark-proposto", "{muted}", "{muted}", "Acréscimo. Marca do rótulo PROPOSTO (anel vazio)."),
    C("mark-lacuna", "#9a6410", "#f0b956", "Acréscimo. Marca e contorno tracejado do rótulo LACUNA. Âmbar escurecido para passar de 3:1 no branco (dá 5,0:1)."),
    C("gate", "{navy-950}", "#f0b956", "Acréscimo. Fundo do degrau 3 (HUMAN_GATE) no medidor de custo; texto sobre ele: `gate-ink`."),
    C("gate-ink", "#ffffff", "#081a2b", "Acréscimo. Texto sobre `gate`."),
]

def hx(h):
    h = h.lstrip('#'); return tuple(int(h[i:i+2], 16)/255 for i in (0, 2, 4))
def lum(h):
    f = lambda c: c/12.92 if c <= 0.03928 else ((c+0.055)/1.055)**2.4
    r, g, b = map(f, hx(h)); return 0.2126*r+0.7152*g+0.0722*b
def cr(a, b):
    la, lb = sorted([lum(a), lum(b)], reverse=True); return (la+0.05)/(lb+0.05)
byname = {t["name"]: t for t in colors}
def val(n, th):
    v = byname[n]["value"]; v = v if isinstance(v, str) else v.get(th, v["light"])
    return val(v[1:-1], th) if v.startswith("{") else v
checks = [("ink","paper"),("ink","wash"),("ink","wash-blue"),("muted","paper"),("muted","wash"),("heading","paper"),
          ("navy-700","paper"),("ice-100","navy-950"),("on-navy","navy-950"),("on-navy","navy-900"),("teal-500","navy-950"),
          ("mark-verificado","paper"),("mark-executado","paper"),("mark-inferido","paper"),("mark-proposto","paper"),("mark-lacuna","paper"),
          ("gate-ink","gate"),("teal-500","paper"),("green-500","paper"),("line-strong","paper"),("on-navy","navy-990")]
for a, b in checks:
    print(f"{a:16} on {b:10}", "  ".join(f"{th}:{cr(val(a,th),val(b,th)):.2f}" for th in ("light","dark")))

S = lambda n, size, lh, w, u, **k: dict(name=n, fontSize=size, lineHeight=lh, fontWeight=w, usage=u, **k)
tokens = {
  "name": "Iniciativa VIA", "version": 1,
  "meta": {"source": "github", "repo": "LucasHRAlmeida/via-hub", "ref": "main@eeafc2e", "paths": {"tokens": ["styles.css", "assets/theme.css", "assets/theme.js"], "assets": ["assets/brand/selo-la31.svg"]}, "synced": "2026-12-11"},
  "color": {"themes": [{"id": "light", "name": "Claro"}, {"id": "dark", "name": "Escuro"}], "tokens": colors},
  "type": {
    "fonts": [],
    "families": {"sans": "Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif",
                 "serif": "Georgia, \"Times New Roman\", serif"},
    "groups": [
      {"name": "Display", "family": "sans", "styles": [
        S("display-lg", "91px", 1.02, 760, "Título do herói (--t-display-lg, clamp 50→91px).", letterSpacing="-0.065em", sample="Evidência vira decisão"),
        S("display-serif", "91px", 1.02, 400, "Palavra em itálico Georgia dentro do título do herói, em `ice-100`.", family="serif", fontStyle="italic", letterSpacing="-0.045em", sample="cuidado"),
        S("display-md", "64px", 1.02, 760, "Título de seção (--t-display-md, clamp 36→64px).", letterSpacing="-0.05em", sample="Módulos da Iniciativa"),
        S("display-sm", "32px", 1.14, 760, "Título secundário (--t-display-sm, clamp 24→32px).", letterSpacing="-0.03em", sample="Regulação Federal de IA"),
        S("t-3xl", "52px", 1.14, 760, "Número de destaque e título de bloco (--t-3xl, clamp 36→52px).", letterSpacing="-0.04em", sample="226836"),
      ]},
      {"name": "Texto", "family": "sans", "styles": [
        S("t-2xl", "31px", 1.22, 760, "Título de cartão primário.", letterSpacing="-0.03em", sample="VIA MENTE — MBRP-8"),
        S("t-xl", "25px", 1.22, 760, "Título de cartão.", letterSpacing="-0.02em", sample="Ponte YouTube ↔ módulos"),
        S("t-lg", "21px", 1.38, 400, "Lide de seção.", sample="Raciocínio clínico auditável, com responsabilidade humana no centro."),
        S("t-md", "18px", 1.68, 400, "Corpo destacado; lide do herói.", sample="Arquitetura modular que transforma evidência em decisão."),
        S("t-base", "16px", 1.68, 400, "Corpo de texto.", sample="Método vira ferramenta quando alguém consegue repetir o caminho."),
        S("t-small", "14px", 1.55, 400, "Texto de apoio.", sample="Médico Generalista (FMRP-USP)"),
        S("t-caption", "12.5px", 1.55, 800, "Rótulo de botão e legenda forte.", sample="Conhecer os módulos"),
        S("t-micro", "11px", 1.38, 800, "Kicker e eyebrow em caixa-alta, tracking 0.15em.", letterSpacing="0.15em", sample="CIÊNCIA E TECNOLOGIA"),
      ]},
    ]},
  "spacing": {"tokens": [{"name": f"s-{n}", "value": f"{v}px", "usage": u} for n, v, u in [
      (1,4,"Folga mínima: entre ponto e rótulo."),(2,8,"Gap de ícone e texto."),(3,12,"Gap entre botões do herói."),(4,16,"Gutter lateral mínimo; padding de cartão compacto."),
      (5,20,"Padding horizontal de botão."),(6,24,"Gap de grade de cartões."),(7,28,"Margem do lide."),(8,32,"Padding de painel."),(9,36,"Margem acima das ações do herói."),
      (10,40,"Bloco entre subseções."),(12,48,"Gutter total do shell (24 de cada lado)."),(14,56,"Respiro entre grupos."),(16,64,"Abertura de seção compacta."),
      (18,72,"Separação de colunas largas."),(22,88,"Seção em telas médias."),(28,112,"Padding vertical de `.section`.")]]},
  "radius": {"tokens": [
      {"name": "radius-sm", "value": "10px", "usage": "Campos e blocos pequenos."},
      {"name": "radius-md", "value": "18px", "usage": "Cartões de módulo."},
      {"name": "radius-lg", "value": "28px", "usage": "Painéis grandes e herói. Também o canto aberto do recorte-folha de painel."},
      {"name": "radius-leaf-open", "value": "12px", "usage": "Canto aberto da marca V (12px 4px 12px 4px): cantos alternados, nunca os quatro iguais."},
      {"name": "radius-leaf-tight", "value": "4px", "usage": "Canto fechado do recorte-folha (marca, painel 4/24, 4/28, 4/36)."},
      {"name": "radius-pill", "value": "999px", "usage": "Botões, badges de status, botão de tema."}]},
  "shadow": {"tokens": [
      {"name": "shadow-panel", "value": "0 24px 60px rgba(6, 42, 71, 0.12)", "usage": "Painel flutuante e cartão em destaque (--shadow)."},
      {"name": "shadow-card", "value": "0 1px 0 rgba(12, 62, 103, 0.1), 0 10px 32px rgba(6, 42, 71, 0.08)", "usage": "Cartão de módulo em repouso."},
      {"name": "shadow-button-light", "value": "0 14px 34px rgba(6, 42, 71, 0.18)", "usage": "Botão `light` (navy) sobre fundo claro."},
      {"name": "shadow-control", "value": {"light": "0 8px 24px rgba(5, 28, 46, 0.18)", "dark": "0 8px 24px rgba(0, 0, 0, 0.36)"}, "usage": "Controle fixo (botão de tema)."}]},
  "layout": {"tokens": [
      {"name": "shell", "value": "1180px", "usage": "Largura máxima do conteúdo (`.shell`)."},
      {"name": "header-h", "value": "76px", "usage": "Altura do cabeçalho fixo; scroll-padding soma 24px."}]},
}
json.dump(tokens, open(os.path.join(OUT, "tokens.json"), "w"), ensure_ascii=False, indent=1)

# tokens.css as compiled
# Tamanhos fluidos: os mesmos clamp() de --t-* no styles.css do hub.
CLAMP = {"display-lg": "clamp(3.15rem, 6vw, 5.7rem)", "display-serif": "clamp(3.15rem, 6vw, 5.7rem)", "display-md": "clamp(2.25rem, 4vw, 4rem)", "display-sm": "clamp(1.5rem, 2.4vw, 2rem)", "t-3xl": "clamp(2.25rem, 3.4vw, 3.25rem)"}
def cval(v):
    return f"var(--{v[1:-1]})" if v.startswith("{") else v
lines = ["/* Iniciativa VIA — generated from tokens.json */", ':root, [data-theme="light"] {']
for t in colors:
    v = t["value"]; v = v if isinstance(v, str) else v["light"]; lines.append(f"  --{t['name']}: {cval(v)};")
for t in tokens["shadow"]["tokens"]:
    v = t["value"]; v = v if isinstance(v, str) else v["light"]; lines.append(f"  --{t['name']}: {v};")
lines += ["}", '[data-theme="dark"] {']
for t in colors:
    v = t["value"]
    if isinstance(v, dict) and "dark" in v: lines.append(f"  --{t['name']}: {cval(v['dark'])};")
    elif isinstance(v, str) and v.startswith("{"): lines.append(f"  --{t['name']}: {cval(v)};")
for t in tokens["shadow"]["tokens"]:
    v = t["value"]
    if isinstance(v, dict): lines.append(f"  --{t['name']}: {v['dark']};")
lines += ["}", ":root {"]
for fam in ("spacing", "radius", "layout"):
    for t in tokens[fam]["tokens"]: lines.append(f"  --{t['name']}: {t['value']};")
for k, v in tokens["type"]["families"].items(): lines.append(f"  --font-{k}: {v};")
for g in tokens["type"]["groups"]:
    for s in g["styles"]:
        fam = s.get("family", g["family"]); ital = "italic " if s.get("fontStyle") == "italic" else ""
        lines.append(f"  --text-{s['name']}: {ital}{s['fontWeight']} {CLAMP.get(s['name'], s['fontSize'])}/{s['lineHeight']} var(--font-{fam});")
lines.append("}")
for g in tokens["type"]["groups"]:
    for s in g["styles"]:
        fam = s.get("family", g["family"])
        decl = [f"font-family: var(--font-{fam})", f"font-size: {CLAMP.get(s['name'], s['fontSize'])}", f"line-height: {s['lineHeight']}", f"font-weight: {s['fontWeight']}"]
        if "letterSpacing" in s: decl.append(f"letter-spacing: {s['letterSpacing']}")
        if "fontStyle" in s: decl.append(f"font-style: {s['fontStyle']}")
        lines.append(f".{s['name']} {{ " + "; ".join(decl) + "; }")
open(os.path.join(OUT, "tokens.css"), "w").write("\n".join(lines) + "\n")
print("ok", len(colors), "colors")
