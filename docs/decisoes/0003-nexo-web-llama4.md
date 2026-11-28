# ADR 0003 — Nexo Web: chatbot embarcado no site com Llama 4, em teste controlado

- Status: proposta (aguarda decisão do mantenedor via PR)
- Data: 2026-11-28
- Origem: ordem do mantenedor na conversa de trabalho (28/11/2026): "versione e planeje com o Cursor e ChatGPT via CLI um teste em produção, para instalar um chatbot no site da VIA, embarcado, 'substituto' do Nexo com Llama-4 da Meta". Insumo: e-mail "Arquitetura Multi-Agente para a Iniciativa VIA" (resumo pedido ao Gemini, assinado "Nexo"), que propõe Curador, Auditor e Nexo no Google AI Studio.
- Escrito por: Claude Code, por ordem do mantenedor. Revisão cruzada: Codex (ChatGPT) via CLI. Cursor CLI: sem login na VM, não consultado (ver plano).

## Contexto

- O site `iniciativa-via.com` é o `via-hub`: estático, GitHub Pages, sem backend.
- O Nexo atual roda fora do repositório, como assistente de empresas da Meta no WhatsApp Business (ADR 0002). As instruções canônicas estão em `nexo/SSOT_OPERACAO.md` e o contrato em `nexo/contrato-nexo.json`.
- O e-mail propõe o AI Studio (Gemini). A ordem do mantenedor troca o modelo por Llama 4 (Meta). Esta ADR guarda a arquitetura de três papéis do e-mail e troca a plataforma.

## Decisão proposta

1. **Nome**: "Nexo Web". É um segundo canal do mesmo Nexo, regido pelo mesmo `SSOT_OPERACAO.md` e pelo mesmo contrato. Não é um novo agente com outra voz. O canal WhatsApp/Meta continua ativo até decisão contrária.
2. **Três papéis, só um deles é modelo de linguagem conversando com o usuário**:
   - **Curador**: script determinístico no CI (`scripts/`), não um LLM. Monta o corpus a partir de `projects.json`, das páginas publicadas e de `nexo/FONTES_EDUCACAO_SAUDE.md`. Recusa indexar arquivo sem fonte registrada (campos de `registroMinimoFonte`) ou sem aviso de limites. Grava o índice com o hash do commit, para cada resposta citar a versão exata da fonte.
   - **Auditor**: duas camadas. (a) Regras determinísticas antes do modelo: palavras e padrões de urgência (dor no peito, falta de ar, desmaio, ideação suicida, sangramento intenso etc.) encerram o fluxo com orientação fixa de emergência (192/SAMU, 188/CVV), sem chamar o LLM. (b) Uma checagem pelo LLM depois da resposta: classifica se há diagnóstico, prescrição ou conduta individual; se houver, a resposta é trocada por uma recusa padrão. O Auditor não é "human-in-the-loop": é filtro automático. Humano só entra na revisão dos registros do teste.
   - **Nexo**: Llama 4 com o texto de `SSOT_OPERACAO.md` como instrução de sistema e os trechos recuperados pelo Curador como contexto. Sem busca na web.
3. **Infraestrutura mínima**: um proxy serverless (proposta: Cloudflare Worker) guarda a chave do provedor, aplica o Auditor, limita taxa e repassa ao modelo. O site só carrega um widget JS leve, que fala com o proxy. Nenhuma chave vai ao navegador nem ao repositório.
4. **Modelo**: Llama 4 Scout (ou Maverick), por um provedor com API compatível com OpenAI. Candidatos: Cloudflare Workers AI (mesmo lugar do proxy), Groq, Together ou a API Llama da Meta. A escolha é decisão do mantenedor (custo, região dos dados, termos de retenção).
5. **Teste em produção, mas fechado**: o widget só aparece com `?nexo=beta` na URL, ou numa página não listada (`/nexo/beta/`). Sem anúncio, sem link no menu, `noindex`. O acesso de verdade é controlado no Worker, por convite revogável que expira em 14 dias. Duração e critérios de parada no plano.

## Correção ao e-mail de origem

O e-mail cita o "Protocolo Semáforo (NICE NG143)" para dor torácica e dispneia. A NG143 é o sistema de semáforo para **febre em menores de 5 anos**, não um protocolo geral de triagem de adultos. O Auditor não deve declarar que aplica a NG143. A lista de sinais de alarme fica como regra própria da VIA, revisada pelo mantenedor, com a fonte que ele escolher.

## O que fica com o HUMAN_GATE

- Escolha do provedor e criação da conta, da chave e do Worker (infraestrutura externa e segredos).
- Revisão LGPD: o texto do usuário pode conter dado de saúde (dado sensível). Proposta: não guardar conversa nem amostras; registrar só metadados (horário, raia, se o Auditor bloqueou, latência).
- Publicação do widget no site (merge do PR de implementação) e o fim do teste.

## Consequências

- Nada desta ADR roda sozinho: este PR só versiona a decisão e o plano.
- O comportamento continua num único texto (`SSOT_OPERACAO.md`), usado pelos dois canais.
- Troca de provedor ou modelo vira mudança de configuração do proxy, sem tocar no site.
