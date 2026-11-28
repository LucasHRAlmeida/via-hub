# ADR 0003 — Nexo Web: agente embarcado no site, Google AI Studio + Gemma + RAG

- Status: proposta (aguarda decisão do mantenedor via PR)
- Data: 2026-11-28
- Origem: ordens do mantenedor na conversa de trabalho (28/11/2026). Primeira: "versione e planeje com o Cursor e ChatGPT via CLI um teste em produção, para instalar um chatbot no site da VIA, embarcado, 'substituto' do Nexo". Segunda, com as respostas às decisões pendentes:
  1. o Nexo atual roda na Meta; o novo agente, embarcado no site, deve ser feito pelo Google AI Studio;
  2. menor custo possível: considerar modelos gratuitos como o Gemma, com RAG;
  3. a base de educação em saúde, incluindo a lista de sinais de alarme, deve ser versionada na `biblioteca-nexo`, montada com conectores (Perplexity, Gemini API etc.);
  4. no horizonte, o Nexo Web substitui o Nexo do WhatsApp/Meta.
- Insumo: e-mail "Arquitetura Multi-Agente para a Iniciativa VIA" (resumo pedido ao Gemini), que propõe Curador, Auditor e Nexo no AI Studio.
- Escrito por: Claude Code. Revisão cruzada: Codex (ChatGPT CLI), ver `nexo/web/REVISAO_CODEX.md`. Cursor CLI: sem login na VM, não consultado.
- Versão anterior desta ADR (mesmo PR) previa Llama 4; substituída pela ordem 1.

## Contexto

- O site `iniciativa-via.com` é o `via-hub`: estático, GitHub Pages, sem backend.
- O Nexo atual é um assistente de empresas da Meta no WhatsApp Business (ADR 0002). As instruções canônicas estão em `nexo/SSOT_OPERACAO.md` e o contrato em `nexo/contrato-nexo.json`.

## Decisão proposta

1. **Nome e papel**: "Nexo Web", segundo canal do mesmo Nexo, regido pelo mesmo `SSOT_OPERACAO.md` e pelo mesmo contrato. Convive com o Nexo da Meta durante o teste e o substitui depois, por decisão do mantenedor ao fim da fase 4.
2. **Plataforma**: Google AI Studio para escrever e testar as instruções e gerar a chave; Gemini API em produção.
3. **Modelo**: Gemma 4 (a versão instrução de maior porte disponível na Gemini API, hoje `gemma-4-31b-it`). Na Gemini API o Gemma não tem custo por token. O Gemini Flash-Lite fica como alternativa paga, se o Gemma falhar na bateria de testes.
4. **Dados de saúde e plano gratuito**: os termos da Gemini API dizem que, no uso não pago, Google pode usar o conteúdo enviado para melhorar produtos, com leitura por revisores humanos, e pedem que não se envie informação sensível ou pessoal. Mensagem de usuário sobre saúde é dado sensível (LGPD, art. 11). Por isso:
   - o projeto Google do Nexo Web terá **conta de faturamento ativada**. Pelos termos, com faturamento ativo todo uso da API conta como serviço pago quanto ao uso dos dados, mesmo de modelo gratuito como o Gemma. O custo de tokens do Gemma continua zero;
   - sem faturamento ativo, só casos sintéticos (fases 1 e 2), nunca conversa real;
   - conferir no texto oficial vigente dos termos antes da fase 3 e registrar a data da conferência.
5. **Três papéis, um só modelo conversando**:
   - **Curador**: script determinístico no CI do `via-hub`, não um LLM. Lê o corpus versionado na `biblioteca-nexo` (ver item 6) e as páginas publicadas do site. Recusa indexar entrada sem os campos de `registroMinimoFonte` ou sem revisão do mantenedor. Grava o índice com o hash do commit de origem.
   - **Auditor**: (a) regra fixa antes do modelo: sinais de alarme da lista revisada encerram o fluxo com mensagem fixa (SAMU 192; CVV 188 para sofrimento emocional), sem chamar o modelo; (b) checagem pelo próprio Gemma depois da resposta: diagnóstico, prescrição, dose, conduta individual ou fonte fora do corpus levam a recusa padrão. É filtro automático, não "human-in-the-loop".
   - **Nexo**: Gemma com o `SSOT_OPERACAO.md` como instrução de sistema e os trechos recuperados como contexto. Sem busca na web em tempo de resposta.
6. **Corpus na biblioteca-nexo**: `05-conhecimento/nexo/corpus-educacao-saude/`. Conectores (Perplexity, Gemini API com busca Google, PubMed etc.) servem só para **achar** a fonte primária. O que entra no corpus é o registro da fonte primária (Ministério da Saúde, sociedade médica, agência), com os campos do contrato e trecho conferido no documento original. Texto gerado pelo conector nunca entra como fonte. Cada entrada nasce `aguarda_revisao` e só vale depois da revisão médica do mantenedor.
7. **RAG ao menor custo**: busca por palavras (BM25) sobre um `corpus.json` estático, sem banco vetorial e sem custo. Embeddings da Gemini API só se a busca simples falhar nos testes.
8. **Proxy**: um serviço mínimo guarda a chave, aplica o Auditor, limita taxa e repassa à Gemini API. Proposta: Cloud Run no mesmo projeto Google (camada gratuita, mesmo faturamento). Alternativa: Cloudflare Worker (plano gratuito). Nenhuma chave no navegador nem em repositório.
9. **Teste em produção, fechado**: o widget só aparece com `?nexo=beta` ou em `/nexo/beta/`, com `noindex`. O acesso real é controlado no proxy, por convite revogável que expira em 14 dias.

## Correção ao e-mail de origem

O e-mail cita o "Protocolo Semáforo (NICE NG143)" para dor torácica e dispneia. A NG143 é o semáforo de **febre em menores de 5 anos**. O Auditor não deve declarar que aplica a NG143. A lista de sinais de alarme fica na `biblioteca-nexo`, montada a partir de fontes primárias e revisada pelo mantenedor.

## O que fica com o HUMAN_GATE

- Criar o projeto Google, ativar o faturamento, gerar a chave e implantar o proxy.
- Revisão médica de cada entrada do corpus e da lista de sinais de alarme.
- Revisão LGPD do fluxo web antes da fase 3. Não guardar conversa nem amostras; registrar só metadados.
- Publicação do widget, fim do teste e desligamento do Nexo da Meta.

## Consequências

- Este PR só versiona a decisão e o plano; nada roda.
- O comportamento continua num único texto (`SSOT_OPERACAO.md`), usado pelos dois canais até a substituição.
- Custo previsto do teste: zero em tokens (Gemma) e camada gratuita do proxy. O faturamento ativado existe para o regime de dados, não para gastar; recomenda-se alerta de orçamento baixo no projeto.
