# Modo operacional

Na VIA, todo artefato produzido por agente presta contas de duas coisas: de onde vem cada afirmação e quanto custou chegar nela. Esta seção diz como isso aparece na tela.

## Rótulos epistêmicos

| Rótulo | Forma | Quando |
| --- | --- | --- |
| Verificado | disco cheio, `mark-verificado` | Conferido numa fonte primária, num teste que roda ou num registro (Gmail, repo, billing). A nota diz qual. |
| Inferido | meio disco, `mark-inferido` | Deduzido de evidência indireta. A nota diz de qual. |
| Proposto | anel vazio, `mark-proposto` | Plano ou sugestão que ainda espera o sim do titular. |
| Executado | quadrado cheio, `mark-executado` | Feito e com rastro (PR, commit, ID do artefato). A nota traz o rastro. |
| Lacuna | anel e borda tracejados, `mark-lacuna` | Faltou dado depois de percorrer a escada inteira: memória, chats, repositório, conectores, navegador. |

- Forma e palavra carregam o sentido; a cor só reforça. Nunca use o rótulo sem a palavra.
- A palavra do titular entra como fato declarado, sem rótulo de inferência.
- "Parece certo" não ganha Verificado. Outro modelo que não contestou algo também não.

## Níveis de custo

| Nível | O que toca | Conduta |
| --- | --- | --- |
| 0 | Leitura e resposta direta | Executa. |
| 1 | Várias etapas dentro do que já está pago | Plano em uma linha e executa. |
| 2 | Crédito pago por uso, consumo alto, VM | Plano, estimativa e um botão: prosseguir, assumir ou pausar. |
| 3 | Dinheiro novo, compra, ato irreversível, publicação externa | HUMAN_GATE: prepara tudo e para na porta. |

- Use `CostLevel` no topo de qualquer plano que toque nível 2 ou 3.
- Escreva "estimativa" ao lado de qualquer número de custo sem medidor.
- O nível 3 é o único lugar do sistema onde `gate` aparece: no claro, navy-950; no escuro, âmbar. Não use `gate` para mais nada.

## Para quem lê em voz alta

O titular costuma ouvir pelo "ler em voz alta". Hash, ID e caminho vão em bloco de código, fora do fluxo da frase, e o rótulo epistêmico vem antes da afirmação, para ser ouvido primeiro.
