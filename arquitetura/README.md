# Mapa Integrado do Ecossistema VIA — v0.1

**Data:** 12/12/2026  
**Estado:** proposta versionada em branch; não mergeada nem publicada.  
**Objetivo:** representar o núcleo VIA, workstation, terceiros, integrações, fontes de verdade e gates de autoridade.

## Tese arquitetural

A VIA é organizada pelo ciclo **conhecimento → interpretação → deliberação → execução → verificação**. A unidade do sistema não é um vendor, repositório ou domínio isolado, mas o ciclo de transformação de informação confiável em decisão responsável e ação verificável.

## Diagrama de contexto

```mermaid
flowchart TB
  HUMAN["Titular / autoridade humana<br/>mandato · decisão · assinatura · HUMAN_GATE"]
  subgraph VIA["INICIATIVA VIA · núcleo próprio"]
    GOV["VIA Câmara / Oráculo<br/>propostas · deliberação · handoffs"]
    KNOW["NEXO / corpus de conhecimento<br/>fontes · evidência · proveniência · HITL"]
    OPS["Operação / agentes<br/>tarefas · testes · automações · ledger"]
    REPOS["Repositórios canônicos<br/>via-hub · via-camara · biblioteca-nexo<br/>consultorio-digital · no-corte · outros"]
    APPS["Interfaces e frentes<br/>Sala VIA · Hub · Consultório Digital<br/>Big History · Guia do Plantonista"]
    HUMAN --> GOV
    GOV --> OPS
    KNOW --> GOV
    OPS --> REPOS
    REPOS --> APPS
    APPS -. retorno / feedback .-> KNOW
  end
  subgraph INFRA["Infraestrutura e acesso"]
    VM["GCP VM codex-base<br/>Ubuntu · CLI · ambiente de execução"]
    TAIL["Tailscale<br/>rede privada / SSH"]
    RC["Claude Remote Control<br/>ponte de sessão"]
    CF["Cloudflare<br/>DNS · Workers · edge"]
    GH["GitHub<br/>Git · PRs · Issues · Pages"]
    RC --> VM
    TAIL --> VM
    GH <--> REPOS
    GH --> APPS
    CF --> APPS
  end
  subgraph AI["Vendors de IA · terceiros"]
    OA["OpenAI / ChatGPT"]
    AN["Anthropic / Claude"]
    XA["xAI / Grok"]
    GE["Google / Cloud / FHIR / Gemini"]
    OA -. análise .-> GOV
    AN -. execução assistida .-> OPS
    XA -. colaboração delimitada .-> APPS
    GE -. cloud / interoperabilidade .-> KNOW
  end
  subgraph PUB["Distribuição e colaboração"]
    P["Publuu<br/>flipbook a partir de PDF"]
    N["Notion · Airtable · Slack"]
    GOV <--> N
    APPS --> P
  end
  HUMAN -->|autoriza mudanças sensíveis| OPS
```

## Inventário de objetos externos

| Objeto | Papel arquitetural | Relação / limite |
|---|---|---|
| OpenAI / ChatGPT | Modelos, Work e conectores | Assistência; não é fonte canônica dos ativos VIA |
| Anthropic / Claude | Claude Code e Remote Control | Execução assistida na workstation, conforme snapshot |
| xAI / Grok | Colaboração delimitada no Big History | Revisão científica humana permanece necessária |
| Google Cloud / FHIR / Firebase / Gemini | Infraestrutura e experimentação de interoperabilidade | Smoke test Patient write/read reportado em 13/11/2026 não equivale a prontidão clínica |
| GitHub | Repositórios, branches, PRs, Issues e GitHub Pages | Fonte versionada; portal declara GitHub Pages |
| Cloudflare | DNS, edge e subdomínios | Zona iniciativa-via.com ativa; apex A/AAAA aponta para GitHub Pages; www CNAME para lucashralmeida.github.io; subdomínios observados proxied |
| Tailscale | Rede privada e acesso SSH | Estado de nós no mapa Claude é fotografia histórica |
| Publuu | Flipbook editorial a partir de PDF | Não edita a fonte e não substitui o repositório |
| Notion / Airtable / Slack | Conhecimento, dados operacionais e colaboração | Definir fonte de verdade e escopo por domínio |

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
5. Merge, deployment, publicação e adoção são eventos distintos.
6. Decisão e assinatura clínica permanecem com o profissional responsável.

## Limites

Este mapa não certifica estado atual da VM, tailnet, serviços, versões de CLI, tráfego, autenticações, integrações ativas, conformidade clínica ou segurança. Relações não verificadas são arquitetura proposta, não prova de integração operacional.

**Gate de publicação:** esta contribuição entra por PR. Não realizar merge, deployment, alterações DNS ou upload Publuu automaticamente.
