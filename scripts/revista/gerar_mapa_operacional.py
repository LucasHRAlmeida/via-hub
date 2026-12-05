import json, html, sys
import pathlib
root = str(pathlib.Path(__file__).resolve().parents[2])
d = json.load(open(root + '/revista/mapa-operacional.json'))
e = html.escape
rows = ''.join(
    f'<article class="f {f["estado"]}"><h2>{e(f["nome"])}</h2><p class="st">{e(f["estado"].replace("-", " "))}</p>'
    f'<dl><dt>Evidência</dt><dd>{e(f["evidencia"])}</dd><dt>Pendência</dt><dd>{e(f["pendencia"])}</dd>'
    f'<dt>Próximo passo</dt><dd>{e(f["proximo_passo"])}</dd></dl></article>' for f in d['frentes'])
hist = ''.join(
    f'<tr><td>{e(h["data"])}</td><td><code>{e(h["comando"])}</code></td><td>{e(h["resultado"])}</td>'
    f'<td>{e(", ".join(h["arquivos"]))}</td></tr>' for h in d['historico'])
css = """:root{color-scheme:light;--navy:#0c3e67;--teal:#19a6c9}
*{box-sizing:border-box}body{margin:0;background:#f7f9fb;color:var(--navy);font-family:system-ui,sans-serif;line-height:1.55}
nav{background:var(--navy);color:#fff;padding:18px max(16px,calc((100vw - 960px)/2))}nav a{color:inherit;text-decoration:none}
main{max-width:960px;margin:0 auto;padding:24px 16px}h1{font-family:Georgia,serif;font-weight:400}
.f{background:#fff;border:1px solid #d5dee6;border-left:6px solid #8a98a5;border-radius:6px;padding:12px 16px;margin:12px 0}
.f.bloqueada{border-left-color:#b3261e}.f.parcial{border-left-color:#c77700}.f h2{margin:0;font-size:1.1rem}
.st{margin:2px 0;font-size:.8rem;letter-spacing:.1em;text-transform:uppercase}dt{font-weight:700;margin-top:6px}dd{margin:0}
table{width:100%;border-collapse:collapse;font-size:.9rem}td,th{border:1px solid #d5dee6;padding:6px;text-align:left;vertical-align:top;overflow-wrap:anywhere}
a:focus-visible{outline:3px solid var(--teal);outline-offset:3px}"""
page = f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Mapa operacional — Experimento X</title>
<style>
{css}
</style>
</head>
<body>
<nav aria-label="Navegação"><a href="../">← Voltar ao hub</a> · <a href="./">Revista</a></nav>
<main id="conteudo">
<h1>Mapa operacional — {e(d["projeto"])}</h1>
<p>Atualizado em {e(d["atualizado_em"])}. Fonte de dados: <a href="mapa-operacional.json"><code>mapa-operacional.json</code></a>. {e(d["regra"])}</p>
<p>Regenerar após editar a fonte: <code>python3 scripts/revista/gerar_mapa_operacional.py</code></p>
<section aria-label="Frentes">{rows}</section>
<h2>Histórico de execuções</h2>
<table><thead><tr><th>Data</th><th>Comando</th><th>Resultado</th><th>Arquivos</th></tr></thead><tbody>{hist}</tbody></table>
</main>
</body>
</html>
'''
open(root + '/revista/mapa-operacional.html', 'w').write(page)
