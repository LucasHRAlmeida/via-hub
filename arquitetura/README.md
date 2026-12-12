# Mapa Integrado do Ecossistema VIA — v0.1

**Data:** 12/12/2026  
**Estado:** proposta versionada em branch; não mergeada nem publicada.  
**Objetivo:** representar o núcleo VIA, workstation, terceiros, integrações, fontes de verdade e gates de autoridade.

## Tese arquitetural

A VIA é organizada pelo ciclo **conhecimento → interpretação → deliberação → execução → verificação**. A unidade do sistema é o ciclo de transformação de informação confiável em decisão responsável e ação verificável.

## Diagrama de contexto

```mermaid
flowchart TB
  HUMAN["Titular / autoridade humana<br/>mandato · decisão · assinatura · HUMAN_GATE"]
  subgraph VIA["INICIATIVA VIA · núcleo próprio"]
    GOV["VIA Câmara / Oráculo<br/>propostas · deliberação · handoffs"]
    KNOW["NEXO / corpus de conhecimento<br/>fontes · evidência · proveniência · HITL"]
    OPS["Operação / agentes<br/>tarefas · testes · automações · ledger"]
    REPOS["Repositórios e artefatos versionados<br/>via-hub · via-camara · biblioteca-nexo<br/>consultorio-digital · no-corte · outros"]
    APPS["Interfaces e frentes<br/>Sala VIA · Hub · Consultório Digital<br/>Big History · Guia do Plantonista"]
    PDF["PDF editorial aprovado"]
    HUMAN --> GOV
    GOV --> OPS
    KNOW --> GOV
    OPS --> REPOS
    REPOS --> APPS
    APPS -. retorno / feedback .-> KNOW
    APPS --> PDF
  end
  subgraph INFRA["Infraestrutura e acesso"]
    VM["GCP VM codex-base<br/>Ubuntu · CLI · execução"]
    TAIL["Tailscale<br/>rede privada / SSH"]
    RC["Claude Remote Control<br/>ponte de sessão"]
    GH["GitHub<br/>Git · PRs · Issues"]
    GHP["GitHub Pages<br/>hospedagem do portal"]
    CF["Cloudflare<br/>DNS · edge · subdomínios"]
    RC --> VM
    TAIL --> VM
    GH <--> REPOS
    GH --> GHP --> APPS
    CF -. DNS do domínio / edge .-> GHP
  end
  subgraph AI["Vendors de IA · terceiros"]
    OA["OpenAI / ChatGPT"]
    AN["Anthropic / Claude"]
    XA["xAI / Grok"]
    GE["Google / Cloud / FHIR / Gemini"]
    OA -. análise / assistência .-> GOV
    AN -. execução assistida .-> OPS
    XA -. colaboração delimitada .-> APPS
    GE -. infraestrutura / interoperabilidade .-> KNOW
  end
  subgraph THIRD["Distribuição e colaboração · terceiros"]
    PUB["Publuu<br/>flipbook a partir de PDF"]
    NOT["Notion · Airtable · Slack"]
    PDF --> PUB
    GOV <--> NOT
  end
  HUMAN -->|autoriza mudanças sensíveis| OPS
```

## Inventário de objetos externos

| Objeto | Papel arquitetural | Limite / observação |
|---|---|---|
| OpenAI / ChatGPT | Modelos, Work e conectores; assistência de pesquisa, síntese e execução mediada. | Não é fonte canônica dos ativos VIA. |
| Anthropic / Claude | Claude Code e Remote Control; execução assistida na workstation. | Snapshot da workstation em 27/11/2026. |
| xAI / Grok | Colaboração delimitada no projeto Big History / no-corte. | Revisão científica humana permanece necessária. |
| Google Cloud / FHIR / Firebase / Gemini | Infraestrutura e experimentação de interoperabilidade. | Patient write/read smoke test reportado em 13/11/2026 não equivale a prontidão clínica. |
| GitHub | Repositórios, branches, commits, PRs, Issues e GitHub Pages. | via-hub declara GitHub Pages como origem de publicação. |
| Cloudflare | DNS, edge e subdomínios. | Zona iniciativa-via.com ativa; apex A/AAAA aponta para GitHub Pages; www CNAME para lucashralmeida.github.io; subdomínios observados proxied. |
| Tailscale | Rede privada e acesso SSH. | Status de nós no mapa Claude é fotografia histórica. |
| Publuu | Flipbook editorial a partir de PDF. | Não substitui a fonte editável e versionada; upload ainda depende da seleção do PDF no widget. |
| Notion / Airtable / Slack | Conhecimento, dados operacionais e colaboração. | Definir fonte de verdade e escopo por domínio. |

## Verificação pontual em 12/12/2026

- GitHub: `LucasHRAlmeida/via-hub` público; branch padrão `main`; permissão de escrita da conexão confirmada.
- README do `via-hub`: declara GitHub Pages e URLs canônicas sob `iniciativa-via.com/via-hub/`.
- Cloudflare: zona `iniciativa-via.com` ativa. DNS apex A/AAAA usa endereços GitHub Pages; `www` CNAME aponta para `lucashralmeida.github.io`. Subdomínios `alto-comando`, `imprensa`, `livro` e `observatorio-imprensa` têm AAAA `100::` proxied.
- Cloudflare Pages: a conta consultada não listou projetos Pages. Portanto, não atribuir a hospedagem do portal a Cloudflare Pages.
- Workstation: topologia e inventário do arquivo “Mapa Claude · Workstation VIA.html”, snapshot de 27/11/2026; não revalidado ao vivo.

## Governança

1. Titular define mandato, prioridades e gates.
2. Câmara delibera e emite tarefas.
3. Agentes executam dentro de escopo e registram evidência.
4. GitHub preserva histórico e revisão.
5. GitHub Pages serve o portal; Cloudflare mantém DNS/edge conforme a configuração observada.
6. Publuu recebe um PDF aprovado; não substitui a fonte editável e versionada.
7. Decisão e assinatura clínica permanecem com o profissional responsável.

## Limites

Este mapa não certifica estado atual da VM, tailnet, serviços, versões de CLI, tráfego, autenticações, integrações ativas, conformidade clínica ou segurança. Relações não verificadas são arquitetura proposta, não prova de integração operacional.

**Gate de publicação:** esta contribuição entra por PR. Não realizar merge, deployment, alterações DNS ou upload Publuu automaticamente.
