<div align="center"><img alt="Selo LA31" src="assets/brand/selo-la31.svg" width="96"><h1>🌐 VIA Hub</h1><h3>Iniciativa VIA — Hub institucional</h3>  <img alt="Público" src="https://img.shields.io/badge/P%C3%9ABLICO-SIM-2ea44f"> <img alt="Idioma" src="https://img.shields.io/badge/IDIOMA-PORTUGU%C3%8AS-0969da"> <img alt="Iniciativa VIA" src="https://img.shields.io/badge/INICIATIVA-VIA-8250df"> <img alt="Hub" src="https://img.shields.io/badge/HUB-INSTITUCIONAL-bf8700"></div>

Repositório canônico do VIA Hub: reúne conteúdo institucional, educação médica, raciocínio clínico, regulação, saúde pública e ferramentas de saúde digital. As demonstrações devem explicitar seu estágio, escopo e limites. <blockquote><strong>Kalos kaghatos</strong> — o belo e o bom juntos: forma cuidada a serviço de conteúdo verdadeiro, verificável e útil. Progressão desta página: Destaque → Publicação → Módulos → Estrutura → Princípios → Desenvolvimento.</blockquote>

## 📰 Destaque: Revista Eletrônica VIA

**[Saúde na Última Semana — Revista Eletrônica VIA](https://iniciativa-via.com/via-hub/revista/)** é a publicação editorial da Iniciativa: curadoria por relevância de saúde pública, ciência, cuidado e tecnologia, com cada alegação epidemiológica, regulatória ou quantitativa ligada à fonte primária correspondente.

- **Edição corrente:** “Os muros e a tarefa”, ensaio de abertura da edição renovada (12/12/2026), de caráter ensaístico e sem alegação factual de resultado.
- **Especial nº 001 — PARAR:** edição ampliada em HTML e PDF, com versões anteriores preservadas em `revista/arquivo/`.
- **Transparência editorial:** [Método](https://iniciativa-via.com/via-hub/revista/metodo.html) e [Correções](https://iniciativa-via.com/via-hub/revista/correcoes.html) públicos; escopo e limites em [`revista/README.md`](revista/README.md).
- **Limite:** conteúdo educativo e editorial; não substitui triagem, diagnóstico nem dados epidemiológicos em tempo real.

## 🌐 Publicação

| Endereço público | Código versionado | Escopo |
| --- | --- | --- |
| <https://iniciativa-via.com/> | `LucasHRAlmeida/LucasHRAlmeida.github.io` | Raiz do domínio institucional |
| <https://iniciativa-via.com/via-hub/> | `LucasHRAlmeida/via-hub` (este repositório) | Hub institucional e seus módulos |

O `index.html` deste repositório é a entrada de `/via-hub/`, não da raiz `/` do domínio. Os dois endereços têm escopos distintos.

## 🧭 Acesso aos módulos

- [Saúde na Última Semana — Revista Eletrônica VIA](https://iniciativa-via.com/via-hub/revista/)
- [Sobre — perfil do fundador](https://iniciativa-via.com/via-hub/sobre/)
- [Mentoria Sincronismo Híbrido — oferta paga](https://iniciativa-via.com/via-hub/mentoria-sincronismo-hibrido/)
- [VIA MENTE — MBRP-8](https://iniciativa-via.com/via-hub/via-mente-mbrp/)
- [VIA Literacia — Programação, Git e GitHub](https://iniciativa-via.com/via-hub/via-literacia-programacao-github/)
- [Ponte YouTube ↔ módulos](https://iniciativa-via.com/via-hub/ponte/)
- [VIA Economia & Saúde](https://iniciativa-via.com/via-hub/via-economia-saude/)
- [Bem-Estar Multissensorial](https://iniciativa-via.com/via-hub/bem-estar-multissensorial/)
- [VIA Soberania Informacional](https://iniciativa-via.com/via-hub/soberania-informacional/), com [Soberania cognitiva](https://iniciativa-via.com/via-hub/soberania-informacional/soberania-cognitiva/) e [Autonomia operacional](https://iniciativa-via.com/via-hub/soberania-informacional/autonomia-operacional/)
- [Regulação Federal de IA em Saúde](https://iniciativa-via.com/via-hub/regulacao-federal-ia/), com [EVAM Conversor](https://iniciativa-via.com/via-hub/regulacao-federal-ia/evam/) e um [laboratório sintético](regulacao-federal-ia/lab/) no repositório

## 🗂️ Estrutura e manutenção

- `index.html`, `styles.css`, `hub.css`, `app.js`, `projects.json` e `assets/` — entrada, apresentação, navegação e catálogo do Hub.
- `sitemap.xml` — [sitemap do Hub](https://iniciativa-via.com/via-hub/sitemap.xml), distinto do [sitemap da raiz](https://iniciativa-via.com/sitemap.xml). Envio de sitemap não equivale a indexação; verifique cada URL no Search Console.
- `robots.txt` — arquivo versionado no projeto; não confundir com o `robots.txt` da raiz do domínio.
- `ai.txt`, `llms.txt` e `humans.txt` — documentação de conteúdo e créditos.
- `SECURITY.md` e `.well-known/` — documentação de segurança no repositório.
- `.github/`, `CONTRIBUTING.md` e `AGENTS.md` — contribuição e manutenção.
- [`docs/decisoes/0001-tese-fundadora.md`](docs/decisoes/0001-tese-fundadora.md) — ADR 0001: tese fundadora da Iniciativa VIA.

## 📜 Princípios editoriais

1. Separar a fonte científica da ferramenta que a utiliza.
2. Declarar estágio, escopo e limitações de cada demonstração.
3. Evitar alegações de capacidade que o protótipo ainda não implementa.
4. Tratar software como argumento verificável, não como peça cenográfica.

## 🛠️ Desenvolvimento local

A partir da raiz do repositório, sirva os arquivos estáticos com `python -m http.server 8000` e abra `http://localhost:8000/`. Essa visualização local não reproduz o prefixo público `/via-hub/`.

---

Dr Lucas HR — Médico Generalista (FMRP-USP)  
CRM-SP: 226836 | CRM-MG: 109752  
[WhatsApp Business: +55 35 98441-0983](https://wa.me/5535984410983)

Iniciativa VIA — Vida Integrada e Autônoma  
Ciência e Tecnologia a serviço do Cuidado.
