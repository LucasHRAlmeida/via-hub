# CostLevel

O cartão de orçamento antes de gastar: nível 0 a 3, um medidor de quatro degraus e a conduta que o nível exige.

- 0 leitura, 1 várias etapas no que já está pago, 2 crédito pago por uso ou consumo alto, 3 dinheiro novo ou ato irreversível.
- O nível 3 pinta o último degrau e a conduta em `gate` (navy no claro, âmbar no escuro) e escreve HUMAN_GATE: a operação para na porta.
- O consumidor fornece `level` e, de preferência, `label` com a operação concreta ("Transcrição em lote na API Gemini"). A estimativa de custo vai no texto ao lado, marcada como estimativa.
- Classifique pelo maior custo que a operação toca, não pelo mais comum.
- O canto do cartão é o recorte-folha 4/28 dos painéis de parceria do hub.
