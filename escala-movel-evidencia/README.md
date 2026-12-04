# Explicações e FAQ da Escala Móvel

O botão flutuante responde perguntas sobre os cálculos do instrumento com um corpus editorial local. A arquitetura segue o FAQ do CAPEX: normalização de perguntas, correspondência por aliases, esclarecimento de ambiguidades, memória curta, fontes e retorno ao trecho da página. A adaptação usa JavaScript clássico para preservar o site estático, sem acrescentar React, servidor ou chamadas a modelos.

## Fonte e reprodução

- `faq-content.js`: fonte editorial única, 21 perguntas com resumo, explicação, fórmula, exemplo quando aplicável, estatuto, fontes e relações.
- `faq-engine.js`: busca determinística, recuperação de cards e memória do tema na aba.
- `faq-widget.js` e `faq-widget.css`: diálogo nativo, formulário, fontes, aprofundamento e todos os temas.
- `explicacoes.html`: leitura contínua gerada, disponível sem JavaScript.

Após editar o corpus:

```sh
node scripts/build-escala-faq.cjs
node tests/escala-faq.test.cjs
node tests/escala-movel.test.cjs
node scripts/build-escala-faq.cjs --check
```

Não editar a leitura contínua à mão. O workflow verifica a correspondência com a fonte. O FAQ não lê as entradas do formulário clínico nem calcula respostas personalizadas: esclarece as fórmulas e os limites publicados. Nenhuma pergunta é enviada à rede ou persistida pelo módulo; a página preexistente continua usando Google Fonts.

## Revisão matemática incluída

A enumeração original percorria 81 configurações extremas e 81 estados em cada uma. Para eventos e utilidade média, a linearidade permite obter os extremos no fecho convexo pelos vértices. Para entropia e valor da informação, tomar somente a faixa dos vértices pode subestimar o máximo.

Nesta revisão:

1. H₂ usa o intervalo de probabilidades do evento: o máximo é 1 bit se esse intervalo contém 0,5.
2. O valor da informação de duas ações é `min(E[delta+], E[(-delta)+])`. O mínimo é atingido nos vértices. Para o máximo, a função é linear de cada lado de `E[delta]=0`; são avaliados os vértices e as misturas de pares com médias de sinais opostos que interceptam esse hiperplano. Todo vértice do corte de um politopo por um hiperplano é um vértice original ou está numa aresta; percorrer todos os pares inclui todas as arestas e só acrescenta pontos admissíveis.
3. A legenda de indeterminação inclui os empates; não afirma que necessariamente existem preferências estritamente opostas.
4. A varredura é descrita como grade finita; a legenda não generaliza ausência de mudanças para toda a amplitude.

O teste de regressão usa dois modelos sobre delta em {-1,+1}: probabilidades positivas de 0,2 e 0,8 dão V=0,2 em cada vértice, mas V=0,5 na mistura central. A entropia da mistura é 1 bit. A mudança é uma correção objetiva do envelope, sem alterar a fórmula pontual do limiar ou os coeficientes da barra.

## Limites para revisão humana

O FAQ explicita: B e C são aproximações de contrastes líquidos; utilidades precisam ser comensuráveis; a auditoria valida presença de texto e caixas, não sua qualidade; a probabilidade da doença permanece fixa; o ranking de nós não é EVPPI por nó; o valor calculado não é o EVSI de um exame real. O recorte do marcador de Pt em 0,5%–99,5% e a convenção B=C=0 foram documentados e preservados. Não foi realizada validação clínica prospectiva.

## Autoria e integração

O titular solicitou em 02/12/2026 explicação detalhada e FAQ flutuante baseado no CAPEX e determinou divisão com Claude Code. Claude implementou motor, widget, CSS e testes do motor no commit `7f582e09b0dfd172de0ff4663e2b628a99bb3a09`, incorporado por cherry-pick. Codex preparou corpus, documento, correção matemática e integração. Coautoria não constitui revisão independente.

A mudança deve seguir branch/PR, conforme `AGENTS.md`. A solicitação de preparar o material e especificar o formato do deploy não é registrada como ordem expressa de merge. A publicação permanece sujeita à decisão do mantenedor; não há infraestrutura nova necessária para este módulo.
