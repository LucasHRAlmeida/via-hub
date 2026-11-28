# Revisão do plano Nexo Web pelo Codex (ChatGPT CLI)

- Data: 2026-11-28
- Ferramenta: `codex exec` (codex-cli 0.172.0, login ChatGPT), modo somente leitura, na VM codex-base.
- Objeto: `docs/decisoes/0003-nexo-web-llama4.md` (hoje `0003-nexo-web-ai-studio-gemma.md`) e `nexo/web/PLANO_TESTE_PRODUCAO.md`, versão inicial.
- Incorporado ao plano: controle de acesso por convite no Worker; filtro por raia na recuperação; links montados pelo proxy; falha do Auditor sem entrega de texto livre; zero falha crítica como critério; injeção pelo corpus e paráfrases na bateria; chave de desligamento no Worker; remoção da amostragem de conversas; documento LGPD antes da fase 3.

## Parecer resumido

Condicionar a fase 3 a: autenticação no proxy, aprovação clínica das mensagens fixas de segurança e revisão LGPD do fluxo web. Até lá, só casos sintéticos.

1. **Riscos clínicos**: palavras-chave perdem urgência descrita indiretamente, com erro de digitação ou espalhada em várias mensagens. Falta comportamento para ambiguidade e falha do Auditor. Distinguir emergência (SAMU 192) de apoio emocional (CVV 188).
2. **Segurança**: injeção de instrução pelo corpus, HTML e links inseguros na saída, abuso do endpoint e consumo acima do orçamento.
3. **LGPD**: texto livre pode conter dado sensível; IP, sessão, logs e chamadas ao provedor entram no mapa de tratamento. A amostragem da ADR divergia do plano.
4. **Erros técnicos**: `?nexo=beta` e `noindex` só escondem; CORS não autentica. Busca sem filtro de raia pode transformar texto institucional em evidência clínica. A bateria anunciava 4 grupos e listava 5; o limiar de 95% aceitava diagnóstico.

Nota: esta revisão foi feita sobre a versão com Llama 4. A troca para AI Studio + Gemma não muda os achados de segurança, clínica e LGPD, que continuam incorporados.
