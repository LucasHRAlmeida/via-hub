/* Fonte editorial do FAQ e da leitura contínua. Gerar: node scripts/build-escala-faq.cjs */
(function (root) {
  'use strict';
  var content = {
    version: '2026-12-02',
    sources: [
      {id:'codigo',title:'Código da Escala Móvel — cálculo implementado',url:'https://github.com/LucasHRAlmeida/via-hub/blob/main/escala-movel-evidencia/index.html'},
      {id:'limiar',title:'Pauker e Kassirer (1980) — The threshold approach to clinical decision making',url:'https://pubmed.ncbi.nlm.nih.gov/7366635/'},
      {id:'voi',title:'Felli e Hazen (1998) — Sensitivity analysis and the expected value of perfect information',url:'https://pubmed.ncbi.nlm.nih.gov/9456214/'},
      {id:'credal',title:'Cozman (2000) — Credal networks',url:'https://doi.org/10.1016/S0004-3702(00)00029-1'},
      {id:'convexo',title:'Cozman — representação convexa e envelopes de probabilidades',url:'https://www.cs.cmu.edu/afs/cs/user/fgcozman/www/Research/QuasiBayesian/FiniteConvex/node4.html'},
      {id:'capex',title:'CAPEX — módulo de FAQ usado como referência de interação',url:'https://github.com/LucasHRAlmeida/capex-ia-o-esbanjamento/blob/main/site/src/components/faq-bot.tsx'}
    ],
    cards: [
      {
        id:'proposito',title:'O que a escala calcula — e o que significa validar meu raciocínio?',
        aliases:['o que calcula','para que serve','validar','validacao','raciocinio','o que e a escala','como funciona'],status:'Interpretação do modelo',section:'#eixo-decisao',sources:['codigo'],related:['limiar','auditoria','limites'],
        summary:'A escala transforma premissas declaradas em consequências verificáveis: compara agir e não agir, mostra a sensibilidade da conclusão e estima quanto valeria esclarecer a incerteza.',
        paragraphs:[
          'A pergunta principal é: dadas estas estimativas de benefício, dano e probabilidade, qual decisão tem maior utilidade esperada? Depois vem outra: essa preferência continua valendo quando variamos as premissas que admitimos não conhecer bem?',
          'O instrumento distingue três objetos: a probabilidade da hipótese, o limiar para agir e a exigência de evidência. Uma hipótese pode ser pouco provável e ainda justificar ação se a perda evitável for muito maior que o dano de intervir. A escala não identifica doenças a partir dos dados: a probabilidade é fornecida por quem a utiliza.',
          'Validar a coerência do cálculo é mostrar que a conclusão decorre das entradas e das regras. Validar empiricamente exige confrontar entradas, modelo e desempenho com observações independentes. O primeiro trabalho pode tornar um conhecimento explícito e refutável; não substitui o segundo.'
        ]
      },
      {
        id:'beneficio',title:'Como o benefício B e o custo C são construídos?',
        aliases:['beneficio','custo','dano evitavel','dano causado','iatrogenia','eficacia','comensurabilidade'],status:'Fórmula implementada; entradas declaradas',section:'#dano-evitavel',sources:['codigo','limiar'],related:['limiar','unidades','convencoes'],
        summary:'B representa o ganho líquido atribuído a tratar quem tem a condição; C representa a perda líquida atribuída a tratar quem não tem. O protótipo estima ambos por produtos de magnitudes, frequências e multiplicadores.',
        formula:'B = (dano da doença / 100) × multiplicador da doença × (eficácia / 100)\nC = (dano iatrogênico / 100) × multiplicador iatrogênico × (frequência do dano / 100)',
        paragraphs:[
          'Uma magnitude de dano não é sua probabilidade. A frequência diz quantas vezes o dano ocorre; a magnitude diz quanto ele pesa quando ocorre. A eficácia é a fração do dano que a intervenção evita quando a hipótese está certa. Os multiplicadores ampliam o peso atribuído à irreversibilidade.',
          'A mesma escala de valor deve ser usada nos dois lados. Se B mede perda funcional e C mede dinheiro sem uma conversão explicitada, a divisão continua possível no computador, mas perde interpretação decisória. Os controles de 0 a 100 são uma escala de utilidade arbitrada, não uma unidade clínica validada.',
          'Na derivação do limiar, B e C são contrastes líquidos entre ações, condicionados à presença ou ausência da condição. Os produtos usados aqui são aproximações desses contrastes. Por exemplo, dano do tratamento também em doentes precisa estar incorporado ao benefício líquido; o protótipo não apresenta uma matriz completa de consequências para cada ação e estado.'
        ],example:'Nas entradas iniciais: B = 0,70 × 1,5 × 0,50 = 0,525; C = 0,25 × 1 × 0,10 = 0,025. Esses valores são unidades de utilidade do modelo, não 52,5% de cura e 2,5% de risco.'
      },
      {
        id:'limiar',title:'Por que o limiar é C / (B + C)?',
        aliases:['limiar','pauker','kassirer','pt','c /','derivacao','de onde vem'],status:'Derivação matemática sob as premissas',section:'#eixo-decisao',sources:['codigo','limiar'],related:['beneficio','probabilidade','exemplo'],
        summary:'O limiar é a probabilidade na qual o ganho esperado de tratar se iguala à perda esperada: pB = (1−p)C. Acima dele, tratar tem vantagem no modelo; abaixo, não tratar.',
        formula:'ΔU = pB − (1−p)C\nΔU = 0 ⇒ pB = C − pC ⇒ p(B+C) = C ⇒ Pt = C/(B+C)',
        paragraphs:[
          'Tomamos não tratar como referência de utilidade incremental zero. Se a hipótese é verdadeira, tratar acrescenta B; se é falsa, acrescenta −C. Antes de saber qual estado vale, ponderamos os dois resultados por p e 1−p. Essa ponderação dá a utilidade esperada incremental.',
          'O limiar depende dos contrastes de consequências, não da estimativa de p. A probabilidade do paciente é comparada ao limiar. Aumentar B reduz o limiar; aumentar C eleva o limiar, mantendo o outro termo fixo.',
          'A derivação exige B e C não negativos e B+C positivo. No código, se ambos forem zero, o marcador assume 50% como convenção de interface. O marcador também é limitado ao intervalo 0,5%–99,5%. Nos extremos degenerados, essa convenção visual pode divergir da regra de utilidade incremental; o limiar teórico deve ser distinguido do marcador recortado.',
          'Na igualdade há indiferença matemática. O booleano pontual usa p > Pt, de modo que a igualdade aparece do lado de não agir. Isso é um desempate de implementação, não demonstração de superioridade de não tratar.'
        ],example:'Com B=0,525 e C=0,025, Pt = 0,025/0,55 = 0,04545, ou 4,545%. Um limiar baixo pode resultar de um grande ganho evitável em relação ao custo; não significa que a hipótese seja provável.'
      },
      {
        id:'probabilidade',title:'Probabilidade pré-teste, margem e valor esperado são a mesma coisa?',
        aliases:['pre teste','probabilidade da doenca','probabilidade do paciente','margem','pontos percentuais','bayes','pos teste'],status:'Definições do cálculo',section:'#posicao-janela',sources:['codigo'],related:['limiar','barra','exemplo'],
        summary:'São grandezas diferentes. p estima a plausibilidade da hipótese; Pt é a fronteira entre ações; p−Pt é a distância à fronteira. ΔU incorpora também a escala das consequências.',
        formula:'Margem = p(%) − Pt(%)\nΔU = (B+C) × (p − Pt), com p e Pt em frações',
        paragraphs:[
          'Uma margem de 10 pontos percentuais não é uma melhora relativa de 10%. Se p=40% e Pt≈4,545%, a margem é aproximadamente 35,455 pontos percentuais.',
          'Duas decisões podem ter a mesma margem e consequências muito diferentes: basta multiplicar B e C por um mesmo fator. O limiar e a margem permanecem, mas a utilidade em jogo e o valor potencial da informação mudam.',
          'Nesta versão, p fica fixo durante a análise credal. Não há atualização bayesiana automática por sensibilidade, especificidade ou razão de verossimilhança de um exame. A escala também não estima p a partir de uma narrativa.'
        ]
      },
      {
        id:'barra',title:'Como a barra de evidência é calculada?',
        aliases:['barra','robustez','evidencia alta','evidencia baixa','intermediaria','0.35','0.65'],status:'Heurística de calibração',section:'#barra-evidencia',sources:['codigo'],related:['convencoes','auditoria','janela'],
        summary:'A barra aumenta perto do limiar, recebe um acréscimo pela irreversibilidade iatrogênica e um ajuste pela janela temporal. É uma regra explícita de calibração, não uma conversão validada entre números e desenhos de estudo.',
        formula:'r = min(|p(%)−Pt(%)| / M, 1)\nb = limitar entre 0 e 1: (1−r) + 0,20×(I_iatro−1) + J\nBaixa: b<0,35; intermediária: 0,35≤b≤0,65; alta: b>0,65',
        paragraphs:[
          'M é a margem considerada plenamente robusta, inicialmente 40 pontos percentuais. Quanto maior a distância ao limiar, maior r e menor a parcela 1−r. O valor absoluto faz a regra valer tanto para uma decisão de agir quanto para uma decisão de não agir.',
          'O termo de irreversibilidade iatrogênica acrescenta 0,10 quando seu multiplicador é 1,5 e 0,20 quando é 2. J acrescenta ou retira exigência conforme a janela. O resultado é recortado para permanecer entre zero e um.',
          'Baixa significa baixa exigência calculada de evidência adicional, não baixa robustez, alta certeza diagnóstica ou autorização automática. A indicação de tipos de estudo na interface expressa uma orientação editorial. Um ensaio pode estimar eficácia e ainda não esclarecer a probabilidade da hipótese naquele indivíduo.',
          'A regra usa distância absoluta ao limiar; não avalia por si só todos os vieses, a precisão de p, a transportabilidade dos estudos ou a qualidade da escala de utilidade.'
        ]
      },
      {
        id:'exemplo',title:'Pode mostrar um cálculo completo com os valores iniciais?',
        aliases:['exemplo','passo a passo','valores iniciais','0.525','4.545','calculo completo'],status:'Exemplo sintético calculado',section:'#eixo-decisao',sources:['codigo'],related:['barra','beneficio','credal'],
        summary:'Nas entradas iniciais, o limiar é aproximadamente 4,545%, a probabilidade declarada é 40% e a utilidade incremental pontual é +0,195. A barra bruta indica baixa exigência, mas a auditoria incompleta a mantém em intermediária.',
        formula:'B=0,525; C=0,025; p=0,40\nPt=4,545%; margem=35,455 pontos\nΔU=0,40×0,525−0,60×0,025=0,195\nr=35,455/40≈0,88636\nb=1−0,88636+0+0,10≈0,21364',
        paragraphs:[
          'Como 0,21364 é menor que 0,35, o nível bruto é baixo. Entretanto, quando os campos do Eixo 4 estão incompletos, a interface mostra intermediária e explica o bloqueio. O bloqueio altera a mensagem da barra; não muda B, C, p ou a enumeração credal.',
          'A análise credal não é repetição desse ponto com ruído: ela substitui os dois multiplicadores, a margem plena e o ajuste temporal pelos suportes especificados. A conclusão robusta depende dos resultados dessas variações.',
          'Este exemplo demonstra o funcionamento aritmético. Nenhum dos números representa uma estimativa clínica colhida de um paciente ou estudo.'
        ]
      },
      {
        id:'janela',title:'Como o tempo disponível altera o resultado?',
        aliases:['janela','tempo disponivel','tempo para decidir','urgencia','espera','horas','fechando'],status:'Convenção explícita do protótipo',section:'#posicao-janela',sources:['codigo'],related:['barra','informacao','limites'],
        summary:'A janela muda a barra de evidência: ampla acrescenta 0,10; estreita subtrai 0,10; fechando subtrai 0,25. Ela não modifica diretamente B, C, p ou o limiar nesta versão.',
        paragraphs:[
          'A intenção é representar que informação adicional só ajuda se chegar antes de perdermos a possibilidade de agir. Uma janela ampla permite exigir mais; uma janela curta reduz a exigência editorial.',
          'Na parte credal, cada valor central J tem três possibilidades: J−0,10, J e J+0,10. Para janela ampla, por exemplo, o suporte é 0,00; 0,10; 0,20.',
          'O código não calcula quanto benefício se perde por hora nem o dano esperado de atrasar a intervenção. Portanto, não representa um modelo temporal completo e não calcula o valor líquido de esperar por um exame.'
        ]
      },
      {
        id:'auditoria',title:'O que o Eixo 4 verifica de fato?',
        aliases:['auditoria','auditar','julgamento','eixo 4','contraexemplo','discordaria','checkbox','trava','conviccao'],status:'Verificação de preenchimento; julgamento humano',section:'#secAudit',sources:['codigo'],related:['proposito','barra','limites'],
        summary:'O Eixo 4 pede um contraexemplo, um achado que mudaria a conduta e três compromissos de revisão do julgamento. O software verifica preenchimento; a qualidade desses argumentos permanece sob avaliação humana.',
        paragraphs:[
          'O contraexemplo obriga a descrever uma situação reconhecível em que a ação estaria errada. O segundo campo pergunta qual informação alcançável a tempo alteraria a decisão. As caixas pedem o melhor argumento contrário, uma explicação além de azar e a ausência de ajuste retrospectivo dos parâmetros à decisão desejada.',
          'A função auditoriaOk exige pelo menos 25 caracteres no contraexemplo, 15 no achado e as três caixas marcadas. Ela não compreende o texto e não certifica que o argumento é verdadeiro, suficiente ou livre de viés.',
          'Se a barra bruta for baixa e a auditoria estiver incompleta, o nível exibido sobe para intermediário. Os indicadores probabilísticos não recebem essa trava: em particular, P(evidência alta) é calculada antes dela. Concluir o formulário não constitui validação científica do modelo.'
        ]
      },
      {
        id:'sensibilidade',title:'O que a varredura univariada permite concluir?',
        aliases:['sensibilidade','varredura','univariada','decide','modula','risco irrelevante','inerte'],status:'Diagnóstico determinístico limitado à grade',section:'#varredura',sources:['codigo','voi'],related:['credal','priorizacao','informacao'],
        summary:'O programa troca um fator por vez por alguns valores predefinidos, mantendo os demais fixos. Registra se algum desses pontos inverte a conduta ou muda o nível da barra.',
        paragraphs:[
          'Decide significa que pelo menos um ponto testado mudou o booleano da conduta; modula significa que o nível da barra mudou sem inversão da conduta; inerte significa que nenhuma dessas mudanças apareceu na grade.',
          'A grade usa três ou cinco valores por fator. Isso não é uma varredura contínua de todos os valores, nem uma análise de todas as interações. Mudanças simultâneas podem alterar uma conclusão que parecia estável quando cada parâmetro era variado isoladamente.',
          'A expressão risco irrelevante deve ser lida estritamente neste recorte, para estas saídas e estes pontos. A varredura não mede o ganho de utilidade de obter informação; uma mudança frequente de decisão pode ter consequência pequena.'
        ]
      },
      {
        id:'credal',title:'O que é o conjunto credal usado aqui?',
        aliases:['credal','prior','cozman','conjunto','envelope','ignorancia','independencia forte'],status:'Família exploratória de distribuições',section:'#credalTitulo',sources:['codigo','credal','convexo'],related:['vertices','massa','limites'],
        summary:'Em vez de escolher uma única distribuição para cada variável incerta, o instrumento admite o fecho convexo de três distribuições locais. As conclusões são avaliadas sob a família conjunta que resulta dessas escolhas.',
        formula:'Distribuições locais: (0,60; 0,30; 0,10), (0,20; 0,60; 0,20), (0,10; 0,30; 0,60)\nK local = todas as combinações convexas dessas três distribuições',
        paragraphs:[
          'Uma distribuição diz quanto peso atribuir a cada um dos três estados possíveis. Um conjunto credal reúne distribuições que permanecem admissíveis. O intervalo de uma resposta exprime desacordo entre essas distribuições, não um intervalo de confiança frequentista nem uma probabilidade de que o intervalo esteja correto.',
          'Os suportes são (1;1,5;2) para cada irreversibilidade, (20;40;60) pontos percentuais para margem plena e (J−0,10;J;J+0,10) para janela. Esses suportes e as massas foram arbitrados para exploração; não foram estimados de uma amostra clínica.',
          'Cada distribuição extrema conjunta é construída como produto das quatro escolhas locais. A extensão forte é o fecho convexo desses produtos. Independência vale nos produtos extremos; uma mistura deles pode introduzir dependência. Isso é diferente de afirmar que toda distribuição da extensão forte é um produto independente.',
          'A família só representa a incerteza que foi incluída. p, eficácia e magnitudes dos danos permanecem fixos nessa análise, mesmo que também sejam incertos no mundo real.'
        ]
      },
      {
        id:'vertices',title:'Por que 81 vértices e 81 estados? São 6.561 pacientes?',
        aliases:['81','80','vertices','estados','6561','6.561','monte carlo','simulacao'],status:'Enumeração exata do modelo discreto',section:'#credalTitulo',sources:['codigo','credal'],related:['massa','credal','informacao'],
        summary:'Há quatro nós com três distribuições locais e três estados cada. São 3⁴=81 configurações extremas e, em cada uma, 3⁴=81 estados. O total é 6.561 avaliações de estados, não observações de pacientes.',
        paragraphs:[
          'Escolher uma distribuição para cada nó define um modelo probabilístico extremo. Escolher um estado para cada nó define uma configuração possível de parâmetros. São dois níveis distintos: crenças admissíveis sobre os parâmetros e valores que os parâmetros podem assumir.',
          'Os laços do código percorrem todas as configurações e todos os estados. Não há sorteio Monte Carlo, seed aleatória, treinamento de rede neural ou amostra observacional. Exato significa ausência de erro de amostragem nessa enumeração finita, ressalvada a precisão numérica do computador.',
          'A margem plena e a janela alteram a barra, mas não entram em ΔU. Por isso certas saídas de utilidade se repetem quando só esses dois nós mudam. Manter os 81 modelos facilita a exposição conjunta das saídas, mas não cria 81 fontes independentes de evidência.'
        ]
      },
      {
        id:'massa',title:'Como se calcula a massa de um estado e uma probabilidade?',
        aliases:['massa','peso','multiplicacao','somatorio','normalizacao','probabilidade conjunta'],status:'Cálculo probabilístico implementado',section:'#credalTitulo',sources:['codigo','convexo'],related:['vertices','tratar','dominancia'],
        summary:'Dentro de cada modelo extremo, a massa de um estado conjunto é o produto das quatro massas locais. A probabilidade de um evento é a soma das massas dos estados em que o evento ocorre.',
        formula:'w(d,i,m,j) = p_d(d) × p_i(i) × p_m(m) × p_j(j)\nP(evento) = soma de w nos estados que satisfazem o evento',
        paragraphs:[
          'Como cada distribuição local soma um, a soma das 81 massas conjuntas também é um. Um exemplo: 0,60×0,20×0,30×0,10 = 0,0036, isto é, 0,36% de massa para aquele estado naquele modelo extremo.',
          'Para calcular P(ΔU>0), o código soma w apenas onde tratar tem vantagem. Para calcular a utilidade esperada, soma w×ΔU em todos os estados. O evento e a utilidade não são intercambiáveis.',
          'Não se somam os 81 modelos extremos como se fossem eventos disjuntos. Cada modelo possui sua própria distribuição normalizada. O envelope compara suas respostas; não atribui automaticamente uma chance de 1/81 a cada modelo.',
          'Para probabilidades de eventos fixos e expectativas lineares, os extremos no fecho convexo são encontrados nos vértices. Para funções não lineares da distribuição, como entropia e valor da informação, também é necessário examinar o interior.'
        ]
      },
      {
        id:'tratar',title:'O que significa P(tratar | parâmetros revelados)?',
        aliases:['p tratar','parametros revelados','chance de tratar','probabilidade de tratar','inverter','virar'],status:'Probabilidade de um evento no modelo',section:'#credalTitulo',sources:['codigo'],related:['dominancia','informacao','probabilidade'],
        summary:'É a massa dos estados de calibração em que ΔU é positivo, supondo conhecidos esses parâmetros. Não é a probabilidade da doença nem a recomendação atual de tratar.',
        formula:'P(tratar após revelar θ) = soma de w(θ) para ΔU(θ)>0\nP(inverter) = 1−P(tratar), se a decisão pontual era tratar; caso contrário, P(tratar)',
        paragraphs:[
          'O condicionamento da legenda é informal: não houve um exame observado nem uma atualização posterior por evidência. Estamos perguntando o que decidiríamos se os parâmetros de calibração fossem revelados.',
          'Em empates ΔU=0, o evento tratar é falso, seguindo o desempate do código. Portanto, P(inverter) pode contar empate como passagem para não tratar quando a decisão pontual era tratar.',
          'P(exigir evidência alta) soma a massa dos estados em que a barra bruta ultrapassa 0,65. Não mede a probabilidade de um estudo futuro ser de alta qualidade, nem usa a trava textual da auditoria.'
        ]
      },
      {
        id:'dominancia',title:'Por que dominância e chance de tratar podem parecer discordar?',
        aliases:['dominancia','domina','indeterminada','robusta','maioria','empate'],status:'Preferência robusta por utilidade esperada',section:'#credalTitulo',sources:['codigo','credal'],related:['tratar','beneficio','informacao'],
        summary:'Dominância compara a utilidade média das ações em cada distribuição admissível. P(tratar) conta a massa dos estados em que tratar vence. Uma conta consequências; a outra conta a frequência ponderada de um sinal.',
        formula:'Tratar domina estritamente se min E[ΔU] > 0\nNão tratar domina estritamente se max E[ΔU] < 0\nCaso contrário: sem dominância estrita',
        paragraphs:[
          'Imagine vantagem de +10 em 40% dos estados e desvantagem de −1 nos outros 60%. A chance de vantagem é 40%, mas a utilidade média é 0,40×10−0,60×1=3,4, favorável a tratar. Uma votação entre estados descartaria o tamanho das consequências.',
          'Indeterminação pode significar distribuições que favorecem ações opostas, mas também ausência de preferência estrita por causa de empate em alguma distribuição. Não é necessariamente p=50%, falta total de informação ou obrigação de esperar.',
          'A robustez é relativa ao conjunto especificado. Excluir uma alternativa plausível ou admitir independência inadequada pode criar aparente estabilidade. E dominância antes da informação não exclui valor positivo de aprender parâmetros e adaptar a ação depois.'
        ]
      },
      {
        id:'informacao',title:'O que é EVPPI e como o valor da informação é calculado?',
        aliases:['evppi','evpi','evsi','valor da informacao','informacao perfeita','exame','pesquisa'],status:'Valor esperado sob o modelo de utilidade',section:'#credalTitulo',sources:['codigo','voi'],related:['beneficio','naolinear','janela'],
        summary:'O cálculo compara escolher uma única ação agora com escolher a melhor ação depois de conhecer os parâmetros de calibração. A diferença é o ganho esperado de utilidade proporcionado por essa revelação perfeita.',
        formula:'V = E[max(0,ΔU(θ))] − max(0,E[ΔU(θ)])',
        paragraphs:[
          'No segundo termo, calculamos primeiro a utilidade média e escolhemos entre tratar e a referência zero. No primeiro, escolhemos a ação em cada estado revelado e só depois fazemos a média. A informação vale pela possibilidade de adaptar a ação, não pela simples redução de incerteza.',
          'No modelo discreto implementado, todos os nós de calibração são revelados conjuntamente; como só os dois multiplicadores entram em ΔU, os demais não agregam valor a essa expressão. É informação perfeita sobre esse bloco, mantendo a incerteza da doença resumida pelo p fixo. Não é EVPPI calculado individualmente para cada nó.',
          'O resultado é um teto bruto para informação sobre esse mesmo bloco. Um exame real oferece informação imperfeita e pode informar outro objeto, como a presença da doença; não é automaticamente limitado pelo valor calculado para parâmetros diferentes. Para EVSI de um exame, seriam necessários seu modelo de resultados, atualização de crenças, custos e efeitos do atraso.'
        ],example:'Se ΔU vale +0,02 ou −0,02, com 50% de chance cada, a melhor ação sem revelação vale zero. Com revelação, escolhemos tratar só no estado positivo: valor 0,5×0,02=0,01. Se as vantagens e perdas fossem dez vezes maiores, a chance de mudança seria igual, mas a informação valeria dez vezes mais.'
      },
      {
        id:'naolinear',title:'Por que olhar só os vértices não basta para entropia e EVPPI?',
        aliases:['interior','nao linear','mistura','maximo','extremos','concavidade'],status:'Propriedade matemática e correção do envelope',section:'#credalTitulo',sources:['codigo','convexo'],related:['entropia','informacao','massa'],
        summary:'Probabilidades e utilidades esperadas são lineares na distribuição. Entropia e valor da informação são funções não lineares: seus máximos podem ocorrer em misturas de vértices.',
        formula:'a = E[max(0,ΔU)]; b = E[max(0,−ΔU)]\nV = min(a,b)\nMistura com λ: E_mix[ΔU] = λE₁[ΔU] + (1−λ)E₂[ΔU]',
        paragraphs:[
          'A entropia binária é máxima em probabilidade 0,5. Se os vértices produzem probabilidades dos dois lados de 0,5, alguma mistura atinge 0,5, mesmo que nenhum vértice o faça. A revisão calcula esse máximo interior em vez de apenas tomar o maior valor nos vértices.',
          'O valor da informação é o mínimo de duas expectativas lineares, a e b; portanto é côncavo. Seu mínimo pode ser obtido nos vértices, mas o máximo também pode ocorrer onde uma mistura torna E[ΔU]=0. Para as duas ações deste instrumento, basta considerar os vértices e as interseções desse hiperplano com pares de vértices de médias opostas.',
          'Exemplo de controle: dois modelos atribuem respectivamente 20% e 80% de chance a ΔU=+1, sendo o outro estado −1. Ambos têm V=0,2. Sua mistura meio a meio tem V=0,5. Usar apenas 0,2 como limite superior subestima o envelope.',
          'A revisão mantém as 6.561 avaliações originais e acrescenta a verificação analítica das misturas para esses máximos. A exatidão continua condicionada aos suportes, distribuições e utilidades definidos.'
        ]
      },
      {
        id:'entropia',title:'O que significa entropia de decisão em bits?',
        aliases:['entropia','shannon','bits','bit','surpresa','h2'],status:'Medida descritiva de incerteza',section:'#credalTitulo',sources:['codigo'],related:['informacao','naolinear','tratar'],
        summary:'H₂ mede a incerteza sobre o evento ΔU>0 sob uma distribuição de calibração. Vale zero se o sinal é certo e um bit quando as chances são 50%–50%. Não mede a gravidade de errar.',
        formula:'H₂(q) = −q log₂(q) − (1−q) log₂(1−q), com 0 log₂(0)=0',
        paragraphs:[
          'Aqui q é P(tratar após revelar os parâmetros), não p da doença. Em q=0 ou q=1, não há incerteza sobre esse evento dentro daquele modelo. Em q=0,5, sua imprevisibilidade binária é máxima.',
          'A mesma entropia pode acompanhar consequências mínimas ou enormes. Por isso o instrumento usa utilidade para o valor da informação, e bits apenas como diagnóstico descritivo.',
          'Para o envelope no fecho convexo, o mínimo está em um dos extremos do intervalo de q. O máximo é um bit se o intervalo contém 0,5; caso contrário, está no extremo mais próximo de 0,5. H₂ não é um intervalo de credibilidade do diagnóstico.'
        ]
      },
      {
        id:'priorizacao',title:'A lista “priorize” identifica o melhor exame ou o EVPPI por nó?',
        aliases:['priorize','priorizacao','no influente','amplitude','influencia','melhor exame'],status:'Heurística descritiva entre vértices',section:'#credalTitulo',sources:['codigo'],related:['sensibilidade','informacao','massa'],
        summary:'Não. Ela compara a amplitude das médias de uma saída quando trocamos a distribuição local de um nó. É uma pista de sensibilidade, sem cálculo de custo ou valor da informação daquele nó.',
        paragraphs:[
          'Para cada nó e cada uma de suas três distribuições locais, o código faz uma média aritmética das saídas dos 27 modelos que compartilham aquela escolha. Depois toma a diferença entre a maior e a menor dessas três médias.',
          'As irreversibilidades são avaliadas por P(tratar); margem e janela, por P(evidência alta). A lista usa dois alvos distintos. Os rótulos priorize e modula usam cortes convencionais de 20 e 5 pontos percentuais.',
          'A média uniforme é um resumo de sensibilidade entre configurações. Não é uma distribuição posterior sobre vértices nem prova de que cada modelo tenha a mesma credibilidade. O ranking não é EVPPI por nó e não determina qual exame comprar ou pedir.'
        ]
      },
      {
        id:'unidades',title:'Em que unidades estão utilidade e valor da informação?',
        aliases:['unidade','unidades','qaly','dinheiro','percentual','escala de perda'],status:'Escala de utilidade arbitrada',section:'#dano-causado',sources:['codigo'],related:['beneficio','informacao','limites'],
        summary:'A letra u representa unidades da escala de utilidade adotada no modelo. Não corresponde automaticamente a dinheiro, QALYs, vidas salvas ou pontos percentuais.',
        paragraphs:[
          'Dividir os controles de dano por 100 normaliza seus valores, mas os multiplicadores podem levar os produtos além de um. Isso é compatível com uma escala de utilidade e não com a interpretação de todos esses produtos como probabilidades.',
          'Multiplicar B e C por dez mantém Pt e a decisão, mas multiplica ΔU e o valor da informação por dez. Logo, comparar valores de informação entre casos exige uma escala comum e uma eliciação consistente das preferências.',
          'Para traduzir esse valor em um orçamento de exame ou pesquisa seria necessário definir uma conversão defensável de utilidade para custo e modelar o processo informacional concreto.'
        ]
      },
      {
        id:'convencoes',title:'Quais números vêm da teoria e quais foram arbitrados?',
        aliases:['arbitrado','convencao','parametros','literatura','origem dos numeros','coeficientes'],status:'Procedência e escolhas do protótipo',section:'#procedencia',sources:['codigo','limiar','credal','voi'],related:['limites','barra','credal'],
        summary:'A comparação por utilidade esperada, a derivação do limiar e a representação credal têm base teórica. Os valores dos controles, suportes, massas e cortes da barra são escolhas exploratórias deste instrumento.',
        paragraphs:[
          'Os multiplicadores 1;1,5;2, a margem plena de 40 pontos, o coeficiente iatrogênico 0,20, os ajustes temporais, os cortes 0,35 e 0,65 e as três distribuições locais não se tornam estimativas empíricas por estarem em uma fórmula.',
          'A análise credal expõe a dependência da conclusão a parte dessas escolhas. Ela não calibra automaticamente as escolhas e não garante cobertura de todas as alternativas plausíveis.',
          'O vínculo entre uma barra alta e a necessidade de um tipo específico de estudo é uma orientação editorial. O desenho que responde à pergunta depende de ela ser diagnóstica, prognóstica, terapêutica ou de valores e preferências.'
        ]
      },
      {
        id:'limites',title:'O que este instrumento ainda não demonstra?',
        aliases:['limite','limitacao','nao demonstra','validado','prospectiva','certeza','garantia','aprende','ia'],status:'Limites declarados',section:'#procedencia',sources:['codigo'],related:['proposito','auditoria','convencoes'],
        summary:'A implementação verifica consequências de um modelo declarado. Não demonstra validade clínica prospectiva, não aprende os parâmetros dos pacientes e não transforma coerência interna em confirmação das premissas.',
        paragraphs:[
          'Faltam uma matriz completa de consequências, a representação explícita de toda incerteza relevante, a estimação de dependências clínicas e um modelo de observação para exames reais. A probabilidade da doença permanece fixa durante a calibração.',
          'O recorte visual do limiar nos extremos e os critérios textuais da auditoria são convenções de implementação. A grade univariada é finita e o ranking de nós usa médias uniformes. A leitura de cada saída precisa preservar esses limites.',
          'O FAQ recupera respostas editoriais versionadas; não é um LLM e não interpreta narrativas clínicas. Uma pergunta fora do corpus recebe uma indicação de ausência de resposta. As perguntas não são enviadas a servidores nem armazenadas pelo módulo.',
          'O desenvolvimento científico seguinte seria testar casos e contraexemplos, revisar utilidades e suportes com especialistas e comparar previsões e decisões com resultados independentes. Isso é um programa de validação, não uma etapa já cumprida.'
        ]
      }
    ]
  };
  if (typeof module === 'object' && module.exports) module.exports = content;
  else root.VIA_ESCALA_FAQ = content;
})(typeof window !== 'undefined' ? window : globalThis);
