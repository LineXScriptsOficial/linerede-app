const db = require('./db');

const ARTIGOS_BASE = [
  {
    id: 1,
    slug: "habitos-simples-produtividade-diaria",
    titulo: "5 hábitos práticos que destravam sua produtividade sem depender de aplicativos caros",
    categoria: "Produtividade",
    autor: "Redação Line Rede",
    tempo_leitura: 4,
    imagem_url: "/img/blog/article-produtividade.jpg",
    resumo: "Pequenos ajustes na primeira hora do dia e na forma como você organiza blocos de foco trazem mais resultado do que listas intermináveis de tarefas.",
    conteudo_parte1: "Quem tenta resolver a falta de tempo instalando cinco aplicativos diferentes costuma descobrir rápido que o problema raramente é a ferramenta. Na maioria das vezes, a sensação de estar ocupado o dia inteiro sem terminar o que importa nasce da fragmentação da atenção: alternar entre mensagens, abas abertas e notificações destrói o ritmo antes mesmo que uma tarefa ganhe tração.",
    conteudo_parte2: "Uma abordagem muito mais eficiente começa com a regra das três prioridades reais. Antes de abrir o e-mail ou o WhatsApp pela manhã, anote em um papel simples quais são as três entregas que fazem o dia valer a pena. Trabalhe na primeira em blocos fechados de 45 minutos, deixando o celular fora do campo de visão durante esse intervalo.",
    conteudo_parte3: "Outro ponto subestimado é o encerramento do expediente. Reservar dez minutos no fim da tarde para revisar pendências e deixar o primeiro passo do dia seguinte já preparado reduz drasticamente a procrastinação matinal. Produtividade sustentável não significa correr mais rápido, e sim eliminar decisões repetitivas e ruídos desnecessários."
  },
  {
    id: 2,
    slug: "recursos-escondidos-celular-dia-a-dia",
    titulo: "Recursos nativos do celular que economizam tempo e bateria no uso diário",
    categoria: "Tecnologia",
    autor: "Redação Line Rede",
    tempo_leitura: 4,
    imagem_url: "/img/blog/article-tecnologia.jpg",
    resumo: "Configurações simples que já vêm instaladas no Android e no iOS ajudam a reduzir distrações, proteger dados móveis e prolongar a autonomia fora da tomada.",
    conteudo_parte1: "Boa parte dos usuários troca de aparelho achando que a bateria perdeu fôlego ou que o sistema ficou lento, quando na verdade dezenas de aplicativos continuam atualizando localização e sincronizando conteúdo em segundo plano sem necessidade. Ajustar permissões individuais para permitir localização apenas durante o uso já gera diferença perceptível logo nos primeiros dias.",
    conteudo_parte2: "Nos sistemas atuais, modos de foco automáticos também substituem com folga apps de terceiros. É possível configurar perfis que silenciam alertas de redes sociais no horário comercial, mantendo liberadas apenas chamadas e mensagens de contatos específicos. Somado ao modo escuro em telas OLED, o ganho de conforto visual e autonomia é imediato.",
    conteudo_parte3: "Vale revisar também periodicamente o cache acumulado por navegadores e mensageiros e ativar a verificação em duas etapas nas contas principais. Pequenas rotinas mensais de manutenção mantêm o aparelho ágil por muito mais tempo e reduzem riscos de segurança em redes Wi-Fi públicas."
  },
  {
    id: 3,
    slug: "curiosidades-espaco-observacao-ceu",
    titulo: "Por que olhamos para o céu e vemos o passado: curiosidades reais sobre o espaço",
    categoria: "Ciência",
    autor: "Redação Line Rede",
    tempo_leitura: 5,
    imagem_url: "/img/blog/article-espaco.jpg",
    resumo: "Da velocidade finita da luz às tempestades silenciosas de outros planetas, entenda fatos fascinantes que a astronomia moderna observa todos os dias.",
    conteudo_parte1: "Quando você observa uma estrela brilhante em uma noite sem nuvens, a luz que chega aos seus olhos partiu dali há dezenas, centenas ou milhares de anos. Como a luz viaja a cerca de 300 mil quilômetros por segundo, até o Sol que enxergamos agora é, na prática, uma imagem de oito minutos atrás. Quanto mais distante o objeto observado por telescópios espaciais, mais antigo é o retrato captado.",
    conteudo_parte2: "Outro detalhe surpreendente envolve os dias e anos de outros planetas do Sistema Solar. Em Vênus, a rotação em torno do próprio eixo é tão lenta — e no sentido oposto ao da maioria dos planetas — que um único dia venusiano dura mais do que o próprio ano que ele leva para dar a volta ao redor do Sol. Já em Júpiter, um dia completo dura menos de dez horas.",
    conteudo_parte3: "Mesmo com décadas de exploração por sondas e satélites, os astrônomos lembram que tudo o que conseguimos observar diretamente com telescópios representa apenas uma fração mínima da matéria existente no universo. Cada nova geração de sensores revela estruturas inéditas e reforça o quanto o céu noturno ainda guarda respostas."
  },
  {
    id: 4,
    slug: "controle-gastos-invisiveis-mes",
    titulo: "Gastos invisíveis no mês: onde o dinheiro escorre sem você perceber",
    categoria: "Finanças",
    autor: "Redação Line Rede",
    tempo_leitura: 4,
    imagem_url: "/img/blog/article-financas.jpg",
    resumo: "Assinaturas esquecidas, taxas de entrega e compras por impulso costumam pesar mais no orçamento do que uma despesa grande planejada.",
    conteudo_parte1: "Quando alguém olha para o extrato bancário no fim do mês e não entende para onde foi o saldo, o culpado quase nunca é um gasto grande isolado. O verdadeiro vilão costuma ser a soma silenciosa de pequenas cobranças recorrentes: dois ou três serviços de streaming quase sem uso, pacotes extras de aplicativos e pedidos frequentes de entrega em dias cansativos.",
    conteudo_parte2: "Um exercício simples de trinta minutos resolve boa parte desse vazamento: liste todas as assinaturas ativas no cartão e cancele imediatamente tudo aquilo que você não utilizou nos últimos quinze dias. Depois, crie uma conta separada ou cofrinho automático para transferir uma quantia fixa no mesmo dia em que o dinheiro entra, antes de começar a gastar.",
    conteudo_parte3: "Com o básico organizado, fica muito mais fácil montar uma reserva de emergência equivalente a alguns meses de despesas essenciais. Ter esse colchão financeiro elimina juros de rotativo e traz tranquilidade real para tomar decisões melhores tanto no trabalho quanto na vida pessoal."
  },
  {
    id: 5,
    slug: "rotina-noturna-qualidade-sono",
    titulo: "O que realmente muda quando você ajusta os últimos 40 minutos antes de dormir",
    categoria: "Bem-estar",
    autor: "Redação Line Rede",
    tempo_leitura: 4,
    imagem_url: "/img/blog/article-saude.jpg",
    resumo: "Dormir mal não depende apenas da quantidade de horas na cama, mas da qualidade do sinal de descanso que você envia ao cérebro antes de apagar a luz.",
    conteudo_parte1: "Muita gente passa oito horas deitada e ainda acorda com sensação de cansaço porque o cérebro levou quase duas horas para desacelerar. Rolagem infinita de vídeos curtos, notificações de trabalho e iluminação fria muito forte mantêm o estado de alerta ativado justamente no momento em que o organismo deveria reduzir a frequência cardíaca.",
    conteudo_parte2: "Especialistas em higiene do sono costumam recomendar um ritual curto e repetível: diminuir a intensidade das luzes da casa cerca de quarenta minutos antes do horário alvo, deixar o telefone carregando longe da cabeceira e manter o quarto fresco e silencioso. Ler algumas páginas em papel ou ouvir um áudio calmo ajuda a criar uma transição previsível.",
    conteudo_parte3: "Manter horários parecidos para acordar, inclusive nos fins de semana, regula o relógio biológico com muito mais eficiência do que tentar compensar no domingo o sono perdido na semana. Em poucas semanas, a concentração durante a manhã e a disposição geral respondem de forma visível."
  },
  {
    id: 6,
    slug: "como-escolher-filmes-series-sem-perder-tempo",
    titulo: "Por que passamos mais tempo escolhendo o que assistir do que vendo o filme",
    categoria: "Entretenimento",
    autor: "Redação Line Rede",
    tempo_leitura: 3,
    imagem_url: "/img/blog/article-entretenimento.jpg",
    resumo: "A sobrecarga de catálogos digitais gera fadiga de decisão; veja jeitos simples de montar uma fila enxuta que realmente combina com você.",
    conteudo_parte1: "Abrir o aplicativo de streaming na sexta à noite e gastar quarenta minutos pulando de trailer em trailer virou rotina comum. Psicólogos chamam esse fenômeno de paradoxo da escolha: quando existem milhares de títulos disponíveis ao mesmo tempo, o medo de escolher algo mediano paralisa a decisão e acaba tirando o prazer do momento.",
    conteudo_parte2: "Uma solução prática é separar o momento de descoberta do momento de assistir. Durante a semana, salve apenas cinco ou seis recomendações confiáveis em uma lista curta. Quando quiser relaxar, escolha entre as três primeiras opções dessa fila enxuta, sem abrir a busca geral nem navegar por vinte categorias.",
    conteudo_parte3: "Também ajuda alternar formatos conforme o tempo disponível: minisséries de temporada única e documentários curtos entregam histórias fechadas sem exigir meses de acompanhamento, deixando o entretenimento muito mais leve."
  },
  {
    id: 7,
    slug: "caminhada-ou-corrida-leve-constancia",
    titulo: "Caminhada rápida ou corrida leve: como começar sem desistir na segunda semana",
    categoria: "Saúde",
    autor: "Redação Line Rede",
    tempo_leitura: 4,
    imagem_url: "/img/blog/article-exercicio.jpg",
    resumo: "O erro mais comum de quem decide sair do sedentarismo é tentar compensar meses parado em um único treino exagerado.",
    conteudo_parte1: "Começar uma atividade física com intensidade alta demais quase sempre termina em dores articulares intensas e abandono precoce. O corpo precisa de adaptação gradual em tendões, fôlego e ritmo cardíaco; por isso, alternar minutos de caminhada firme com trotes leves costuma ser a porta de entrada mais inteligente.",
    conteudo_parte2: "Nos primeiros trinta dias, a métrica principal não deve ser distância nem velocidade, e sim constância: sair três ou quatro vezes por semana durante vinte e cinco minutos vale muito mais do que correr uma hora no domingo e ficar dez dias parado. Use um tênis confortável e hidrate-se antes e depois.",
    conteudo_parte3: "Com o tempo, a liberação regular de endorfina melhora o humor, reduz o estresse acumulado do trabalho e melhora até a postura durante o dia. Quando o hábito se consolida, evoluir a carga acontece naturalmente."
  },
  {
    id: 8,
    slug: "trabalho-remoto-limites-espaco-foco",
    titulo: "Trabalho remoto com equilíbrio: como separar vida pessoal e expediente em casa",
    categoria: "Carreira",
    autor: "Redação Line Rede",
    tempo_leitura: 4,
    imagem_url: "/img/blog/article-trabalho.jpg",
    resumo: "Trabalhar de qualquer lugar traz liberdade real, mas exige rituais claros para que a casa não vire um escritório aberto 24 horas.",
    conteudo_parte1: "A flexibilidade do trabalho remoto e dos negócios digitais eliminou horas perdidas no trânsito, mas trouxe um desafio novo: quando o computador fica na mesma sala onde você descansa, a linha entre horário produtivo e tempo livre desaparece facilmente. Responder mensagens tarde da noite passa a parecer normal, aumentando a exaustão.",
    conteudo_parte2: "Definir um espaço fixo — mesmo que seja uma mesa pequena bem iluminada — e encerrar o navegador de trabalho ao fim do horário combinado cria um limite psicológico saudável. Sair para uma caminhada curta logo após fechar o notebook funciona como um substituto natural do trajeto de volta para casa.",
    conteudo_parte3: "Para quem atua com criação de conteúdo, vendas ou projetos próprios na internet, organizar horários fixos de criação, análise de métricas e atendimento evita o improviso e garante crescimento contínuo sem sacrificar a saúde mental."
  },
  {
    id: 9,
    slug: "agentes-de-ia-assistentes-que-executam-tarefas",
    titulo: "Agentes de IA: dos chatbots que respondem aos assistentes que executam tarefas",
    categoria: "Inteligência Artificial",
    autor: "Redação Line Rede",
    tempo_leitura: 5,
    imagem_url: "/img/blog/capa-9.jpg",
    resumo: "A grande aposta das empresas de IA é transformar conversas em ações: agendar, pesquisar, comparar e concluir tarefas com supervisão humana.",
    conteudo_parte1: "Durante os primeiros anos da onda generativa, a experiência com inteligência artificial se resumia a perguntar e receber um texto. A tendência que mais ganhou espaço desde então é a dos agentes: sistemas que recebem um objetivo, dividem o trabalho em etapas, usam ferramentas como navegador, planilhas e agenda e voltam com a tarefa concluída ou com dúvidas pontuais.",
    conteudo_parte2: "Na prática, isso já aparece em atendimento ao cliente, triagem de e-mails, pesquisa de preços e automação de processos internos. O desafio é a confiabilidade: um agente que erra um passo no meio do caminho pode propagar o erro adiante, por isso as soluções mais maduras mantêm pontos de aprovação humana antes de ações irreversíveis, como pagamentos ou envios.",
    conteudo_parte3: "Para quem trabalha com conteúdo, vendas ou pequenos negócios, o caminho mais seguro é começar por tarefas repetitivas e de baixo risco, medir o tempo economizado e só então ampliar a autonomia. A pergunta útil deixou de ser o que a IA sabe responder e passou a ser o que ela pode resolver sozinha com segurança."
  },
  {
    id: 10,
    slug: "ia-no-proprio-aparelho-celulares-e-notebooks",
    titulo: "IA rodando no próprio aparelho: o que muda em celulares e notebooks",
    categoria: "Inteligência Artificial",
    autor: "Redação Line Rede",
    tempo_leitura: 4,
    imagem_url: "/img/blog/capa-10.jpg",
    resumo: "Chips com unidades dedicadas à IA permitem resumir, traduzir e editar fotos sem enviar tudo para a nuvem.",
    conteudo_parte1: "Fabricantes de celulares e computadores passaram a incluir nos processadores uma unidade específica para cálculos de inteligência artificial, conhecida como NPU. A ideia é executar modelos menores diretamente no aparelho, em vez de depender sempre de servidores remotos, o que reduz a espera e permite usar alguns recursos até sem internet.",
    conteudo_parte2: "O ganho mais citado é a privacidade: tarefas como transcrever uma reunião, resumir mensagens ou organizar fotos podem acontecer sem que o conteúdo saia do dispositivo. Também há economia de custo para as empresas, já que parte do processamento deixa de ocorrer em data centers. Em contrapartida, modelos locais costumam ser menos poderosos que os maiores da nuvem.",
    conteudo_parte3: "O resultado é um modelo híbrido: o aparelho resolve o que é simples e sensível, e a nuvem entra quando a tarefa exige mais capacidade. Ao comprar um novo celular ou notebook, vale entender quais recursos de IA funcionam localmente e quais dependem de conexão e, em alguns casos, de assinatura."
  },
  {
    id: 11,
    slug: "modelos-de-raciocinio-fim-da-corrida-por-tamanho",
    titulo: "Modelos de raciocínio: por que a IA passou a \"pensar\" antes de responder",
    categoria: "Inteligência Artificial",
    autor: "Redação Line Rede",
    tempo_leitura: 5,
    imagem_url: "/img/blog/capa-11.jpg",
    resumo: "Em vez de apenas aumentar o tamanho dos modelos, laboratórios investem em dar mais tempo de cálculo para problemas difíceis.",
    conteudo_parte1: "Por anos, a regra dominante foi simples: modelos maiores, treinados com mais dados, davam respostas melhores. Uma mudança recente foi a popularização dos chamados modelos de raciocínio, que gastam mais processamento na hora da resposta, testando caminhos intermediários antes de apresentar a conclusão. Isso melhorou o desempenho em matemática, programação e análise de problemas com várias etapas.",
    conteudo_parte2: "A troca é conhecida: respostas mais lentas e mais caras em troca de maior precisão em tarefas complexas. Por isso, muitas plataformas oferecem modos distintos, um rápido para perguntas simples e outro mais cuidadoso para problemas difíceis. Escolher o modo certo passou a fazer parte do uso profissional dessas ferramentas.",
    conteudo_parte3: "Mesmo com os avanços, nenhum modelo está livre de erros ou de respostas seguras demais sobre fatos incorretos. A boa prática continua sendo conferir números, fontes e conclusões importantes antes de usá-los em decisões, relatórios ou publicações."
  },
  {
    id: 12,
    slug: "regulacao-de-ia-europa-e-brasil",
    titulo: "Regulação da IA: o que a Europa já definiu e o que tramita no Brasil",
    categoria: "Inteligência Artificial",
    autor: "Redação Line Rede",
    tempo_leitura: 5,
    imagem_url: "/img/blog/capa-12.jpg",
    resumo: "O AI Act europeu criou regras por nível de risco, enquanto o Brasil discute seu marco legal no Congresso.",
    conteudo_parte1: "A União Europeia aprovou o AI Act, primeira grande lei abrangente sobre inteligência artificial, que classifica os sistemas por nível de risco. Aplicações consideradas inaceitáveis são proibidas, as de alto risco, como as usadas em contratação ou crédito, recebem exigências de transparência e supervisão, e as demais têm obrigações mais leves. A aplicação é feita em fases ao longo dos anos.",
    conteudo_parte2: "No Brasil, o projeto de lei do marco legal da inteligência artificial (PL 2338/2023) segue a mesma lógica de classificação por risco e prevê direitos como explicação sobre decisões automatizadas e revisão humana. O tema continua em debate no Congresso Nacional, inclusive pontos como direitos autorais, então vale acompanhar as versões mais recentes do texto.",
    conteudo_parte3: "Para empresas e criadores, o recado prático é documentar como a IA é usada, informar quando um conteúdo foi gerado por máquina e evitar aplicações que decidam sobre pessoas sem qualquer revisão humana. Quem se organiza cedo tende a sofrer menos quando as regras forem consolidadas."
  },
  {
    id: 13,
    slug: "video-gerado-por-ia-e-autenticidade-de-conteudo",
    titulo: "Vídeos gerados por IA e a corrida para provar o que é real",
    categoria: "Inteligência Artificial",
    autor: "Redação Line Rede",
    tempo_leitura: 4,
    imagem_url: "/img/blog/capa-13.jpg",
    resumo: "Geradores de vídeo ficaram convincentes, e plataformas apostam em marcas de origem para ajudar o público a distinguir o que é filmado do que é sintético.",
    conteudo_parte1: "Ferramentas capazes de gerar vídeos curtos a partir de texto evoluíram rápido e hoje produzem cenas realistas, com movimento de câmera e iluminação coerentes. Isso abriu espaço para publicidade, animação e storytelling de baixo custo, mas também aumentou a dificuldade de saber quando uma imagem em movimento foi realmente filmada.",
    conteudo_parte2: "Como resposta, a indústria vem adotando padrões de credenciais de conteúdo, como o C2PA, que registram em metadados a origem e as edições de um arquivo. Plataformas sociais passaram a exigir rótulos para conteúdo sintético e alguns geradores inserem marcas d'água. Nenhuma dessas medidas é infalível, já que metadados podem ser removidos.",
    conteudo_parte3: "Para o espectador, os melhores hábitos continuam sendo desconfiar de vídeos chocantes sem fonte, buscar a mesma notícia em veículos conhecidos e observar detalhes como mãos, textos na tela e sincronia da voz. Para criadores, avisar quando houver IA no processo protege a credibilidade do canal."
  },
  {
    id: 14,
    slug: "assistentes-de-codigo-e-o-trabalho-do-programador",
    titulo: "Assistentes de código: como a IA está mudando o trabalho de quem programa",
    categoria: "Inteligência Artificial",
    autor: "Redação Line Rede",
    tempo_leitura: 5,
    imagem_url: "/img/blog/capa-14.jpg",
    resumo: "Sugestões automáticas aceleram tarefas repetitivas, mas revisão humana, testes e segurança continuam sendo responsabilidade da pessoa.",
    conteudo_parte1: "Assistentes de programação baseados em IA se tornaram comuns em editores de código. Eles sugerem trechos, escrevem testes, explicam erros e ajudam a traduzir um código de uma linguagem para outra. Muitos desenvolvedores relatam ganho de velocidade em tarefas repetitivas, enquanto problemas de arquitetura seguem exigindo experiência.",
    conteudo_parte2: "O principal risco é aceitar sugestões sem entender o que fazem. Código gerado pode conter falhas de segurança, usar bibliotecas desatualizadas ou simplesmente não resolver o problema real. Equipes mais maduras mantêm revisão obrigatória, testes automatizados e regras claras sobre quais dados internos podem ser enviados às ferramentas.",
    conteudo_parte3: "Para quem está começando, a recomendação é usar a IA como tutora, pedindo explicações e comparando alternativas, em vez de apenas copiar o resultado. A habilidade que ganha valor é saber especificar bem o problema, avaliar a solução e manter o sistema compreensível ao longo do tempo."
  },
  {
    id: 15,
    slug: "golpes-com-deepfake-e-voz-clonada",
    titulo: "Golpes com voz clonada e deepfake: como se proteger no dia a dia",
    categoria: "Segurança Digital",
    autor: "Redação Line Rede",
    tempo_leitura: 4,
    imagem_url: "/img/blog/capa-15.jpg",
    resumo: "Criminosos já usam áudio e vídeo sintéticos para se passar por parentes e executivos; algumas regras simples reduzem muito o risco.",
    conteudo_parte1: "Com poucos segundos de áudio disponíveis em redes sociais, programas de clonagem de voz conseguem imitar o timbre de uma pessoa. Golpistas usam isso em ligações em que fingem ser um filho ou parente em situação de urgência, pedindo transferência imediata via Pix. Também há casos de vídeos falsos usados em fraudes corporativas.",
    conteudo_parte2: "A defesa mais eficaz é quebrar a urgência: desligar e ligar de volta para o número conhecido, ou fazer uma pergunta que só a pessoa verdadeira saberia. Muitas famílias combinam uma palavra-código para emergências. Em empresas, pedidos de pagamento fora do fluxo normal devem ter dupla confirmação por canais diferentes.",
    conteudo_parte3: "Também vale limitar a exposição de áudios e vídeos em perfis públicos, ativar a verificação em duas etapas e desconfiar de qualquer pedido que combine pressa, segredo e dinheiro. Em caso de golpe, registre boletim de ocorrência e avise imediatamente o banco para tentar bloquear a transferência."
  },
  {
    id: 16,
    slug: "data-centers-de-ia-energia-e-chips",
    titulo: "O custo oculto da IA: energia, chips e a corrida por data centers",
    categoria: "Inteligência Artificial",
    autor: "Redação Line Rede",
    tempo_leitura: 5,
    imagem_url: "/img/blog/capa-16.jpg",
    resumo: "O crescimento da IA depende de chips avançados e muita eletricidade, o que movimenta investimentos bilionários e preocupa reguladores.",
    conteudo_parte1: "Treinar e operar modelos de IA exige grandes quantidades de processadores gráficos e aceleradores especializados, abrigados em data centers que consomem muita energia e água para refrigeração. A demanda por esses chips impulsionou o valor de fabricantes de semicondutores e levou grandes empresas de tecnologia a anunciar investimentos pesados em infraestrutura.",
    conteudo_parte2: "O impacto elétrico passou a ser tema de planejamento: empresas buscam contratos de energia renovável, usinas dedicadas e chips mais eficientes, enquanto governos discutem onde instalar novos centros. O Brasil tem atraído interesse por ter matriz elétrica com grande participação de fontes renováveis.",
    conteudo_parte3: "Para o usuário comum, isso se reflete em preços de assinaturas, limites de uso e na pressão por modelos menores e mais eficientes. A eficiência energética tende a ser tão importante quanto a capacidade bruta na próxima fase da tecnologia."
  },
  {
    id: 17,
    slug: "ia-para-criadores-e-pequenos-negocios",
    titulo: "Como criadores e pequenos negócios usam IA sem perder a própria voz",
    categoria: "Negócios Digitais",
    autor: "Redação Line Rede",
    tempo_leitura: 4,
    imagem_url: "/img/blog/capa-17.jpg",
    resumo: "Roteiros, legendas e análises de dados podem ser acelerados, desde que a identidade e a revisão final continuem humanas.",
    conteudo_parte1: "Criadores de conteúdo e donos de pequenos negócios estão entre os que mais aproveitam a IA generativa: ela ajuda a organizar ideias, transcrever vídeos, sugerir títulos, responder perguntas frequentes de clientes e resumir métricas. O ganho de tempo é real, principalmente em tarefas de bastidor que antes consumiam horas.",
    conteudo_parte2: "O risco é a padronização. Textos gerados sem edição tendem a soar genéricos e parecidos com os de outros perfis, o que enfraquece a marca. Uma boa prática é usar a IA para o primeiro rascunho ou para estruturar a pesquisa e reservar à pessoa o exemplo, a opinião e o tom que tornam o conteúdo reconhecível.",
    conteudo_parte3: "Também é importante revisar fatos, respeitar direitos autorais de imagens e músicas e avisar o público quando houver material sintético relevante. Quem trata a IA como assistente, e não como substituta, costuma ganhar produtividade sem perder confiança."
  },
  {
    id: 18,
    slug: "polvo-tres-coracoes-sangue-azul-e-nove-cerebros",
    titulo: "Três corações, sangue azul e braços que pensam: o que faz do polvo um animal tão estranho",
    categoria: "Natureza",
    autor: "Redação Line Rede",
    tempo_leitura: 5,
    imagem_url: "/img/blog/capa-18.jpg",
    resumo: "O polvo é um dos animais mais comentados da biologia marinha, e não é por acaso.",
    conteudo_parte1: "O polvo é um dos animais mais comentados da biologia marinha, e não é por acaso. Ele tem três corações, sangue azul e um corpo sem esqueleto rígido, o que permite que passe por frestas muito menores do que o próprio tamanho. O único elemento duro é o bico, e é ele que define se o animal consegue atravessar determinado espaço. Dois dos corações bombeiam o sangue até as brânquias, enquanto o terceiro envia o sangue oxigenado para o restante do corpo. Há ainda um detalhe curioso: o coração principal pode parar de bater enquanto o polvo nada, e por isso ele costuma preferir se arrastar pelo fundo do mar para economizar energia.",
    conteudo_parte2: "A cor azulada do sangue vem da hemocianina, uma proteína com cobre que transporta oxigênio de forma eficiente em águas frias e pouco oxigenadas. Já a fama de ter \"nove cérebros\" nasce do sistema nervoso incomum do animal. Existe um cérebro central, mas grande parte dos neurônios fica espalhada pelos braços, que conseguem reagir e explorar o ambiente com bastante autonomia. Pesquisadores lembram que isso não significa nove mentes independentes. Significa que parte das decisões motoras é tomada no próprio braço, sem esperar uma ordem vinda do centro.",
    conteudo_parte3: "A inteligência do polvo aparece em laboratórios e aquários. Há registros de animais que aprenderam a abrir potes com tampa de rosca para pegar comida, que escaparam de tanques e que passaram a reagir de maneira diferente a cada tratador. Eles também mudam de cor e de textura em poucos segundos para se camuflar. Apesar de tudo isso, a vida do polvo é curta, e dura de um a três anos conforme a espécie. Essa combinação de inteligência e vida breve intriga cientistas e hoje inspira pesquisas em robótica flexível e em neurociência."
  },
  {
    id: 19,
    slug: "pix-historia-numeros-e-impacto",
    titulo: "Do primeiro dia aos recordes: como o Pix mudou a forma de pagar no Brasil",
    categoria: "Economia",
    autor: "Redação Line Rede",
    tempo_leitura: 5,
    imagem_url: "/img/blog/capa-19.jpg",
    resumo: "O Pix foi lançado pelo Banco Central no fim de 2020 e transformou a forma de pagar, transferir e receber dinheiro no Brasil.",
    conteudo_parte1: "O Pix foi lançado pelo Banco Central no fim de 2020, depois de um longo caminho de estudos, regulamentação e testes que começou anos antes. A proposta central era transferir dinheiro em segundos, a qualquer hora e em qualquer dia, inclusive fins de semana e feriados, sem as tarifas que antes pesavam em TED e DOC. O número de transações do primeiro dia era pequeno perto do que viria depois, mas já mostrava o potencial da ideia.",
    conteudo_parte2: "O crescimento foi muito rápido. Em poucos anos, o Pix passou a registrar bilhões de transações por mês e superou meios tradicionais, como boleto e cartão de débito, em volume de operações, segundo os dados divulgados pelo próprio Banco Central. A instituição publica estatísticas atualizadas em seu site, com recordes diários que se renovam com frequência, principalmente em datas de grande consumo e em dias de pagamento.",
    conteudo_parte3: "A mudança também foi de perfil. No início, a maior parte das operações acontecia entre pessoas físicas, mas o uso se espalhou para o comércio, para o pagamento de contas e para serviços de todos os tamanhos. Pequenos vendedores passaram a receber por QR Code sem maquininha, e muita gente que não tinha conta em banco entrou no sistema financeiro. Como todo meio de pagamento popular, o Pix também virou alvo de golpistas, e por isso o Banco Central publica orientações de segurança e mantém mecanismos de devolução em casos de fraude."
  },
  {
    id: 20,
    slug: "amazonia-maior-bacia-hidrografica-do-mundo",
    titulo: "Amazônia: os números por trás da maior bacia hidrográfica do planeta",
    categoria: "Natureza",
    autor: "Redação Line Rede",
    tempo_leitura: 5,
    imagem_url: "/img/blog/capa-20.jpg",
    resumo: "A bacia amazônica é a maior bacia hidrográfica do mundo, e o rio Amazonas é o maior em volume de água.",
    conteudo_parte1: "A bacia amazônica é a maior bacia hidrográfica do mundo, e o rio Amazonas é o maior em volume de água. Seu comprimento é calculado em cerca de 6.937 quilômetros por fontes oficiais brasileiras, embora a medição exata do tamanho do rio, comparada à do Nilo, ainda seja motivo de debate entre geógrafos. O que não gera discussão é a vazão. O Amazonas despeja no Atlântico uma quantidade de água doce tão grande que a mancha de água menos salgada pode ser percebida a muitos quilômetros da foz.",
    conteudo_parte2: "A floresta não é importante só por sua extensão. A umidade liberada pelas árvores forma massas de ar carregadas de vapor que viajam pelo continente e ajudam a abastecer de chuva outras regiões da América do Sul. Pesquisadores chamam esse fenômeno de rios voadores. Por isso, o desmatamento na região tem efeitos que ultrapassam as fronteiras da própria floresta e podem alterar o regime de chuvas em áreas agrícolas e em grandes cidades.",
    conteudo_parte3: "A Amazônia também abriga uma das maiores biodiversidades do planeta, com milhares de espécies de plantas, peixes, aves e mamíferos, e muitas ainda sem descrição científica completa. Povos indígenas e comunidades ribeirinhas vivem na região há séculos e mantêm conhecimentos sobre manejo de recursos que interessam à ciência. Hoje, projetos de bioeconomia tentam gerar renda com frutos, óleos e fibras sem derrubar a mata, e esse é um dos principais caminhos discutidos para unir conservação e desenvolvimento local."
  },
  {
    id: 21,
    slug: "cafe-no-brasil-historia-e-lideranca",
    titulo: "Como o café chegou ao Brasil e virou a base da economia por mais de um século",
    categoria: "História",
    autor: "Redação Line Rede",
    tempo_leitura: 5,
    imagem_url: "/img/blog/capa-21.jpg",
    resumo: "O café é originário da Etiópia e chegou ao Brasil em 1727, por Belém, trazido da Guiana Francesa pelo sargento-mor Francisco de Mello Palheta.",
    conteudo_parte1: "O café é originário da Etiópia e chegou ao Brasil em 1727, por Belém, trazido da Guiana Francesa pelo sargento-mor Francisco de Mello Palheta. As primeiras lavouras eram pequenas, mas o cultivo se expandiu no século seguinte pelo Vale do Paraíba, entre o sul do Rio de Janeiro e o leste de São Paulo. Nessa região, as grandes fazendas, apoiadas no trabalho de pessoas escravizadas, transformaram o café no principal produto de exportação do Império.",
    conteudo_parte2: "Em 1850, o Brasil já era o maior produtor mundial, com cerca de 40% da produção total, e a liderança se consolidou de vez nas décadas seguintes. A riqueza do café financiou ferrovias, portos e o crescimento de cidades como São Paulo, além de atrair imigrantes europeus e asiáticos para as lavouras do Oeste Paulista depois da abolição. A economia, porém, ficou muito dependente de um único produto e sofria a cada crise de preços internacionais.",
    conteudo_parte3: "Hoje o Brasil continua como o maior produtor e exportador e é o segundo maior consumidor da bebida, respondendo por cerca de um terço da produção mundial. Minas Gerais lidera no café arábica, e o Espírito Santo se destaca no conilon. A história do setor teve choques fortes, como a geada negra de 1975, que destruiu lavouras no Paraná, então grande produtor, e deslocou a produção para outras regiões. Hoje a pesquisa se concentra em variedades resistentes ao calor e à seca, porque o clima passou a ser o maior desafio dos cafeicultores."
  },
  {
    id: 22,
    slug: "ciclos-do-sono-como-funciona-uma-noite",
    titulo: "Quatro, cinco ciclos por noite: entenda como o sono é dividido",
    categoria: "Saúde",
    autor: "Redação Line Rede",
    tempo_leitura: 4,
    imagem_url: "/img/blog/capa-22.jpg",
    resumo: "Dormir não é um estado único e contínuo.",
    conteudo_parte1: "Dormir não é um estado único e contínuo. Durante a noite, o cérebro alterna entre fases de sono sem movimentos rápidos dos olhos, chamadas de não REM, e o sono REM. As três primeiras fases são não REM e vão do sono leve ao sono profundo, quando o corpo se recupera fisicamente. A quarta fase é o sono REM, associado aos sonhos mais vívidos e à consolidação de memórias. Cada ciclo completo dura entre 90 e 120 minutos, e um adulto costuma passar por quatro ou cinco deles a cada noite.",
    conteudo_parte2: "A quantidade de sono necessária muda com a idade. Pré-escolares precisam de 10 a 12 horas, adolescentes de cerca de 9 horas, e adultos de 7 a 9 horas por dia. O sono REM ocupa entre 20% e 25% da noite de um adulto, enquanto recém-nascidos entram direto nessa fase. Isso ajuda a entender por que acordar no meio de um ciclo, principalmente no sono profundo, deixa a pessoa atordoada e com a sensação de que dormiu pouco, mesmo depois de muitas horas na cama.",
    conteudo_parte3: "Algumas medidas simples ajudam a manter os ciclos preservados: horários regulares para deitar e acordar, quarto escuro e silencioso, pouca cafeína no fim da tarde e menos telas antes de dormir. Ronco alto, pausas na respiração e cansaço persistente durante o dia podem indicar distúrbios como a apneia do sono, que precisam de avaliação médica. Dormir bem não é luxo, é uma das bases da saúde, do humor e do desempenho no trabalho e nos estudos."
  },
  {
    id: 23,
    slug: "ainda-estou-aqui-oscar-historico-para-o-brasil",
    titulo: "Ainda Estou Aqui: como o filme de Walter Salles conquistou o primeiro Oscar do Brasil",
    categoria: "Cinema",
    autor: "Redação Line Rede",
    tempo_leitura: 5,
    imagem_url: "/img/blog/capa-23.jpg",
    resumo: "Em 2 de março de 2025, na 97ª cerimônia do Oscar, em Los Angeles, o filme Ainda Estou Aqui venceu na categoria de Melhor Filme Internacional.",
    conteudo_parte1: "Em 2 de março de 2025, na 97ª cerimônia do Oscar, em Los Angeles, o filme Ainda Estou Aqui venceu na categoria de Melhor Filme Internacional. Foi a primeira estatueta da história do cinema brasileiro. O prêmio foi recebido pelo diretor Walter Salles, que dedicou a conquista a Eunice Paiva e às duas mulheres que a interpretaram nas telas, Fernanda Torres e Fernanda Montenegro. O longa também disputou os prêmios de Melhor Filme e, com Fernanda Torres, de Melhor Atriz.",
    conteudo_parte2: "A produção conta a trajetória de Eunice Paiva, que ficou viúva depois do desaparecimento do marido, o ex-deputado Rubens Paiva, durante a ditadura militar, e precisou reconstruir a vida e criar cinco filhos enquanto buscava respostas. O roteiro parte do livro de memórias escrito por seu filho, Marcelo Rubens Paiva. Fernanda Torres interpreta Eunice na maior parte do filme, e Fernanda Montenegro aparece na fase final da personagem. Selton Mello integra o elenco principal.",
    conteudo_parte3: "A vitória encerrou uma espera de 26 anos, desde que Central do Brasil, também dirigido por Salles, disputou a mesma categoria, e foi a quinta indicação brasileira nela. O sucesso alcançou plateias de vários países e reacendeu o debate sobre a memória do período militar. Para o setor audiovisual do país, o prêmio ajudou a ampliar o interesse internacional por produções brasileiras e voltou a chamar atenção para a importância do financiamento público à cultura."
  },
  {
    id: 24,
    slug: "artemis-ii-a-viagem-ao-redor-da-lua",
    titulo: "Artemis II: a missão tripulada que levou humanos mais longe do que nunca",
    categoria: "Espaço",
    autor: "Redação Line Rede",
    tempo_leitura: 4,
    imagem_url: "/img/blog/capa-24.jpg",
    resumo: "A missão Artemis II, da NASA, foi o primeiro voo tripulado do programa Artemis e marcou a volta de astronautas ao entorno da Lua depois de mais de cinco décadas.",
    conteudo_parte1: "A missão Artemis II, da NASA, foi o primeiro voo tripulado do programa Artemis e marcou a volta de astronautas ao entorno da Lua depois de mais de cinco décadas. A cápsula não pousou na superfície nem entrou em órbita lunar. Em vez disso, contornou o satélite em uma trajetória de ida e volta e retornou à Terra no dia 10 de abril de 2026, com pouso no Oceano Pacífico, perto de San Diego, na Califórnia.",
    conteudo_parte2: "Durante o trajeto, a tripulação, comandada por Reid Wiseman, chegou a 406.771 quilômetros da Terra e superou o recorde de distância que pertencia à Apollo 13. Isso fez deles as pessoas que mais se afastaram do planeta na história. Em 6 de abril, os astronautas fotografaram a Lua eclipsando o Sol, uma imagem que poucos seres humanos já tiveram a chance de ver de perto.",
    conteudo_parte3: "O objetivo principal do voo era testar a nave Orion e seus sistemas de suporte à vida com gente a bordo, antes das etapas seguintes do programa, que prevê o retorno de humanos à superfície lunar. Os dados coletados servem para validar equipamentos, comunicação e o procedimento de reentrada na atmosfera. A missão também reforçou o interesse em usar a Lua como base para futuras viagens a Marte."
  },
  {
    id: 25,
    slug: "chapada-diamantina-cachoeira-da-fumaca-poco-azul",
    titulo: "Chapada Diamantina: trilhas, cachoeiras e águas azuis no coração da Bahia",
    categoria: "Viagem",
    autor: "Redação Line Rede",
    tempo_leitura: 5,
    imagem_url: "/img/blog/capa-25.jpg",
    resumo: "A Chapada Diamantina, no interior da Bahia, é um dos destinos de ecoturismo mais procurados do país.",
    conteudo_parte1: "A Chapada Diamantina, no interior da Bahia, é um dos destinos de ecoturismo mais procurados do país. O relevo de serras, vales e cânions reúne trilhas para todos os níveis, de caminhadas curtas até travessias de vários dias. A região virou parque nacional em 1985 e hoje tem como base cidades como Lençóis e Vale do Capão, onde é possível contratar condutores locais, que são recomendados em quase todos os roteiros.",
    conteudo_parte2: "A Cachoeira da Fumaça é o cartão-postal da região. Ela fica no Vale do Capão e tem queda de mais de 300 metros, tão alta que a água muitas vezes se desmancha em névoa antes de chegar ao fundo, o que explica o nome. Para vê-la de cima, é preciso fazer uma trilha de cerca de 6 quilômetros, com trechos de subida e muita pedra. A recomendação é sair cedo, levar água e usar calçado fechado.",
    conteudo_parte3: "Outro ponto muito citado é o Poço Azul, uma gruta inundada de águas cristalinas em que o visitante faz flutuação em horários específicos, quando a luz do sol cria um efeito azulado. A visita é controlada para proteger o local, então vale reservar com antecedência. A melhor época para a maioria dos passeios costuma ser a estação mais seca, quando as trilhas estão firmes e há menos risco de enchentes nos rios."
  },
  {
    id: 26,
    slug: "feijoada-e-arroz-com-feijao-origem-da-mesa-brasileira",
    titulo: "Arroz, feijão e feijoada: a história por trás dos pratos mais brasileiros",
    categoria: "Culinária",
    autor: "Redação Line Rede",
    tempo_leitura: 4,
    imagem_url: "/img/blog/capa-26.jpg",
    resumo: "O arroz com feijão do dia a dia reúne influências de povos que formaram o país.",
    conteudo_parte1: "O arroz com feijão do dia a dia reúne influências de povos que formaram o país. O arroz chegou com os portugueses, o feijão já era cultivado e consumido por povos indígenas, e a combinação foi se firmando nas casas ao longo dos séculos. Do ponto de vista nutricional, a dupla se tornou popular porque une cereal e leguminosa, o que ajuda a compor uma refeição completa e barata para muita gente.",
    conteudo_parte2: "Já a feijoada tem origem mais debatida. Uma versão muito repetida diz que o prato nasceu nas senzalas, a partir das sobras de carne de porco que eram dadas às pessoas escravizadas. Historiadores da alimentação, porém, apontam que a origem exata é desconhecida, e que na Europa já havia há séculos cozidos de feijão com carnes. Em outras palavras, a feijoada brasileira parece ser uma adaptação de uma tradição antiga, feita com o feijão-preto e os ingredientes disponíveis aqui.",
    conteudo_parte3: "Os acompanhamentos que hoje parecem inseparáveis, como arroz branco, farofa, couve refogada e laranja, foram incorporados mais tarde, provavelmente no final do século XIX. A feijoada se firmou como prato de sábado e de celebração em restaurantes e casas de todas as regiões, ganhando variações como a versão com feijão-fradinho e a que leva menos carne. Mais do que uma receita, ela virou um símbolo de convivência à mesa."
  },
  {
    id: 27,
    slug: "pantanal-planicie-alagavel-onca-pintada",
    titulo: "Pantanal: a maior planície alagável do mundo e o território da onça-pintada",
    categoria: "Natureza",
    autor: "Redação Line Rede",
    tempo_leitura: 5,
    imagem_url: "/img/blog/capa-27.jpg",
    resumo: "O Pantanal é considerado a maior planície alagável do planeta.",
    conteudo_parte1: "O Pantanal é considerado a maior planície alagável do planeta. Sua área aproximada é de 179 mil quilômetros quadrados, divididos entre Brasil, Bolívia e Paraguai, e a maior parte fica em território brasileiro, nos estados de Mato Grosso e Mato Grosso do Sul. Durante o período das chuvas, os rios transbordam e cobrem grandes extensões de terra. Na seca, a água recua e deixa lagoas, pastagens naturais e áreas de mata expostas.",
    conteudo_parte2: "Esse ciclo de cheia e seca ajuda a explicar a riqueza de vida da região. Levantamentos brasileiros citam 271 espécies de peixes, cerca de 580 de aves, 174 de mamíferos, 131 de répteis, 57 de anfíbios e mais de 2.000 espécies de plantas, embora os números variem conforme o recorte de área. O tuiuiú, ave-símbolo do Pantanal, divide o espaço com araras-azuis, jacarés, capivaras, antas, ariranhas e sucuris.",
    conteudo_parte3: "A onça-pintada é o grande símbolo do bioma. É o maior felino das Américas e tem uma das mordidas mais fortes entre os felinos. Estimativas citadas pela National Geographic falam em cerca de 5 mil animais na região, o que torna o Pantanal um dos melhores lugares do mundo para observá-la na natureza. Mesmo assim, avistar uma onça continua sendo raro e exige paciência e guias experientes. Incêndios e secas severas dos últimos anos aumentaram a preocupação de pesquisadores com a conservação da área."
  },
  {
    id: 28,
    slug: "selic-e-reserva-de-emergencia-onde-deixar-o-dinheiro",
    titulo: "Taxa Selic e reserva de emergência: como os juros influenciam onde guardar dinheiro",
    categoria: "Finanças",
    autor: "Redação Line Rede",
    tempo_leitura: 4,
    imagem_url: "/img/blog/capa-28.jpg",
    resumo: "Entenda o que é a Selic, como ela afeta a renda fixa e por que a reserva de emergência pede segurança e liquidez, e não a maior rentabilidade possível.",
    conteudo_parte1: "A taxa Selic é a taxa básica de juros da economia brasileira e é definida periodicamente pelo Comitê de Política Monetária do Banco Central. Ela serve de referência para o custo do crédito e para o rendimento de muitas aplicações de renda fixa. Quando a Selic está alta, produtos simples e seguros, como os pós-fixados, tendem a render mais, o que facilita montar uma reserva sem assumir risco. Quando está baixa, o rendimento cai, mas a função da reserva continua a mesma.",
    conteudo_parte2: "A reserva de emergência serve para cobrir imprevistos, como perda de renda, problemas de saúde ou um conserto urgente. A orientação mais comum entre educadores financeiros é guardar o equivalente a alguns meses das despesas essenciais, e quem tem renda variável costuma ser aconselhado a ter um valor maior. O mais importante nesse dinheiro não é o rendimento, e sim a liquidez, ou seja, a possibilidade de resgatar a qualquer momento sem perder valor.",
    conteudo_parte3: "Por isso, especialistas costumam indicar produtos pós-fixados com liquidez diária, como o Tesouro Selic e alguns CDBs que permitem resgate imediato. Antes de escolher, vale conferir se o produto tem garantia do Fundo Garantidor de Créditos, quais são as taxas e como funciona o imposto de renda sobre o rendimento. Este texto tem caráter informativo e não substitui a orientação de um profissional certificado."
  },
  {
    id: 29,
    slug: "vitamina-d-sol-alimentacao-e-exames",
    titulo: "Vitamina D: como o corpo produz, quem precisa de atenção e quando suplementar",
    categoria: "Saúde",
    autor: "Redação Line Rede",
    tempo_leitura: 4,
    imagem_url: "/img/blog/capa-29.jpg",
    resumo: "A vitamina D é um nutriente importante para o sistema imunológico, o sistema digestivo, o circulatório e o nervoso, além de participar da absorção de cálcio pelos ossos.",
    conteudo_parte1: "A vitamina D é um nutriente importante para o sistema imunológico, o sistema digestivo, o circulatório e o nervoso, além de participar da absorção de cálcio pelos ossos. A principal fonte é a exposição da pele ao sol, que estimula o corpo a produzi-la. Por isso, o Ministério da Saúde destaca que a exposição correta ao sol é a principal forma de obter a vitamina, mais do que a alimentação.",
    conteudo_parte2: "As recomendações de tempo de exposição variam bastante, porque dependem da cor da pele, da idade, do horário, da época do ano e da região onde a pessoa vive. Também é preciso equilibrar esse cuidado com a proteção contra o câncer de pele, evitando o sol nos horários de radiação mais forte e utilizando roupas e protetor quando a exposição for longa. A alimentação contribui com peixes gordurosos, ovos e alimentos fortificados, mas em quantidades menores.",
    conteudo_parte3: "Idosos, pessoas que passam o dia em ambientes fechados, quem tem pele muito escura e quem apresenta algumas condições de saúde podem ter mais risco de deficiência. O diagnóstico é feito por exame de sangue, e a suplementação só deve começar com indicação médica, já que o excesso também causa problemas. Antes de comprar qualquer cápsula por conta própria, o ideal é conversar com um profissional de saúde."
  },
  {
    id: 30,
    slug: "reserva-de-emergencia-passo-a-passo",
    titulo: "Reserva de emergência: quanto guardar, onde deixar e como começar do zero",
    categoria: "Finanças",
    autor: "Redação Line Rede",
    tempo_leitura: 7,
    imagem_url: "/img/blog/capa-30.jpg",
    resumo: "Um guia prático para montar o colchão financeiro: valor ideal, produtos de renda fixa com liquidez, regras de imposto e erros comuns.",
    conteudo_parte1: "Ela não existe para render muito. Existe para estar lá, na hora certa, com o valor inteiro. Isso muda o jeito de escolher onde guardar: primeiro a liquidez, depois o rendimento, e o risco precisa ser o menor possível.",
    conteudo_parte2: "Esse número pode mudar conforme o seu perfil. Alguns critérios ajudam a decidir entre três e doze meses:",
    conteudo_parte3: "A reserva deve ficar em aplicações de renda fixa, de baixo risco e com resgate rápido. As opções mais usadas no Brasil são três.",
    conteudo_html: "<h2>O dinheiro que você só nota quando falta</h2>\n<p>A geladeira pifa no mesmo mês em que vence o IPVA. O carro vai para a oficina na semana do aniversário da filha. Todo mundo conhece um mês assim.</p>\n<p>Quem tem reserva resolve com uma transferência. Quem não tem acaba no cartão ou no cheque especial, pagando juros que passam longe do que qualquer investimento rende. Por isso a reserva de emergência vem antes de ações, fundos imobiliários ou qualquer outra aplicação.</p>\n<p>Ela não existe para render muito. Existe para estar lá, na hora certa, com o valor inteiro. Isso muda o jeito de escolher onde guardar: primeiro a liquidez, depois o rendimento, e o risco precisa ser o menor possível.</p>\n<h2>Quanto guardar de verdade</h2>\n<p>A regra mais repetida entre educadores financeiros é guardar o equivalente a seis meses das suas despesas essenciais. Despesas essenciais são aquelas que você não consegue cortar de um mês para o outro: aluguel ou financiamento, condomínio, contas de água, luz e internet, alimentação, transporte, plano de saúde, remédios e parcelas de dívidas. Lazer, assinaturas de streaming e compras por impulso ficam fora dessa conta.</p>\n<p>Esse número pode mudar conforme o seu perfil. Alguns critérios ajudam a decidir entre três e doze meses:</p>\n<ul>\n<li>Quem tem emprego estável, com carteira assinada e uma segunda renda na casa, pode se sentir seguro com três a seis meses.</li>\n<li>Quem trabalha como autônomo, freelancer ou tem renda variável costuma precisar de um colchão maior, entre nove e doze meses.</li>\n<li>Famílias com dependentes, pessoas com problemas de saúde crônicos e quem mora sozinho também devem tender ao valor mais alto.</li>\n</ul>\n<p>Para chegar ao valor, some as despesas essenciais dos últimos três meses, calcule a média e multiplique pelo número de meses escolhido. Se a média for R$ 3.000 e a meta for seis meses, a reserva alvo é de R$ 18.000.</p>\n<h2>Onde deixar o dinheiro</h2>\n<p>A reserva deve ficar em aplicações de renda fixa, de baixo risco e com resgate rápido. As opções mais usadas no Brasil são três.</p>\n<h3>Tesouro Selic</h3>\n<p>É um título público pós-fixado, que acompanha a taxa Selic definida pelo Banco Central. Como o risco de preço é muito baixo e o resgate ocorre no dia útil seguinte, ele é a escolha clássica para a reserva. Pode haver taxa de custódia cobrada pela B3, com regras de isenção para valores menores, então consulte as condições vigentes no site do Tesouro Direto.</p>\n<h3>CDB com liquidez diária</h3>\n<p>O certificado de depósito bancário é um empréstimo que você faz ao banco. Os que permitem resgate a qualquer momento costumam pagar uma porcentagem do CDI, a taxa que acompanha de perto a Selic. Muitos bancos digitais oferecem rendimento de 100% do CDI ou mais em CDBs de liquidez diária. Esses títulos contam com a proteção do Fundo Garantidor de Créditos (FGC), que cobre valores até um limite por CPF em cada instituição, de acordo com as regras vigentes do FGC.</p>\n<h3>Contas remuneradas e fundos DI</h3>\n<p>Algumas contas digitais rendem automaticamente um percentual do CDI sobre o saldo parado. Fundos de renda fixa referenciados em DI também podem servir, mas cobram taxa de administração, que reduz o ganho. Compare sempre o rendimento líquido depois das taxas e dos impostos.</p>\n<h2>Impostos e custos que mudam o resultado</h2>\n<p>Os rendimentos de renda fixa pagam Imposto de Renda pela tabela regressiva, que diminui conforme o tempo de aplicação. As alíquotas são maiores para resgates em prazos curtos e menores para prazos longos, e a tabela completa está disponível no site da Receita Federal. O imposto incide apenas sobre o lucro, não sobre o valor investido. Existe ainda o IOF, que incide sobre resgates feitos nos primeiros dias da aplicação e deixa de ser cobrado depois de um curto período.</p>\n<p>Isso significa que um título com rentabilidade bruta um pouco menor, mas com menos taxas, pode render mais no bolso do que outro que parece melhor no anúncio. Por isso, ao comparar produtos, observe o rendimento líquido simulado e leia o regulamento de resgate.</p>\n<h2>Como começar do zero</h2>\n<p>Se você hoje não tem nada guardado, a ideia de juntar vários milhares de reais pode parecer distante. O segredo é dividir o objetivo em etapas pequenas e automatizar o processo.</p>\n<ol>\n<li>Defina a meta final com base nas suas despesas essenciais.</li>\n<li>Comece com uma primeira meta curta, como um mês de despesas, para ganhar confiança.</li>\n<li>Escolha um valor fixo mensal, mesmo pequeno, e programe a transferência automática para o dia em que o salário cai.</li>\n<li>Use rendas extras, como restituição do imposto de renda, 13º salário e vendas de objetos parados, para acelerar.</li>\n<li>Mantenha a reserva em uma conta separada, para não misturar com o dinheiro do dia a dia.</li>\n</ol>\n<p>Guardar R$ 300 por mês dá R$ 3.600 em um ano, o que já cobre cerca de um mês de despesas para muita gente. Em dois ou três anos, o colchão ganha corpo, e o rendimento mensal da renda fixa ajuda a repor a inflação.</p>\n<h2>Erros comuns que atrapalham</h2>\n<ul>\n<li>Deixar a reserva em investimentos de risco, como ações, que podem estar em queda justamente quando você precisa do dinheiro.</li>\n<li>Usar a reserva para gastos planejados, como viagens ou troca de celular. Para isso, crie um objetivo separado.</li>\n<li>Esquecer de repor o valor depois de usar. Ao sacar, volte ao plano de aportes até recompor a meta.</li>\n<li>Prender o dinheiro em produtos com prazo de carência ou data de vencimento longa.</li>\n</ul>\n<p>Uma reserva bem montada traz tranquilidade e liberdade para tomar boas decisões, como recusar um emprego ruim ou negociar uma dívida com calma. É o primeiro passo de qualquer plano financeiro e, na prática, o que mais protege o orçamento. Regras de imposto e limites de garantia podem mudar, então vale confirmar as informações em fontes oficiais antes de aplicar.</p>\n<h2>Na prática</h2>\n<p>Se for começar por um passo só, comece pequeno e automático: R$ 100 por mês, transferidos no dia do pagamento, valem mais do que a promessa de juntar tudo \"quando sobrar\". Nunca sobra. O hábito forma a reserva, e o rendimento é detalhe.</p>\n"
  },
  {
    id: 31,
    slug: "cartao-de-credito-fatura-rotativo-como-sair-das-dividas",
    titulo: "Cartão de crédito: como a fatura funciona e como sair do rotativo",
    categoria: "Finanças",
    autor: "Redação Line Rede",
    tempo_leitura: 7,
    imagem_url: "/img/blog/capa-31.jpg",
    resumo: "Entenda fechamento e vencimento, por que o rotativo pesa tanto, qual é o teto de juros em vigor e que caminhos existem para renegociar.",
    conteudo_parte1: "O cartão de crédito é, na prática, um empréstimo de curto prazo que o banco libera a cada compra. Pago em dia e por inteiro, dá até quase dois meses de folga sem juros. Pago pela metade, vira uma das dívidas mais caras do mercado. Conhecer as datas da fatura e o que acontece no rotativo é o que separa uma coisa da outra.",
    conteudo_parte2: "Uma lei federal limita o total de juros e encargos cobrados em dívidas de cartão a um múltiplo do valor original da dívida. Isso impede que a conta cresça sem limite, mas não torna o rotativo barato, e o custo final continua sendo muito alto.",
    conteudo_parte3: "Existem dois métodos populares para organizar o pagamento. No método bola de neve, você quita primeiro a menor dívida, o que dá motivação com vitórias rápidas. No método avalanche, ataca-se primeiro a dívida com maior taxa, o que economiza mais dinheiro no final. Ambos funcionam, e o melhor é aquele que você consegue manter.",
    conteudo_html: "<h2>A fatura que parece pequena até virar bola de neve</h2>\n<p>Você parcela o celular em dez vezes, o tênis em três, a viagem em seis. Cada parcela, sozinha, cabe no mês. O problema é a soma.</p>\n<p>O cartão de crédito é, na prática, um empréstimo de curto prazo que o banco libera a cada compra. Pago em dia e por inteiro, dá até quase dois meses de folga sem juros. Pago pela metade, vira uma das dívidas mais caras do mercado. Conhecer as datas da fatura e o que acontece no rotativo é o que separa uma coisa da outra.</p>\n<h2>O que é o rotativo e por que ele é perigoso</h2>\n<p>Se você paga o valor total da fatura até o vencimento, não há juros. Se paga apenas uma parte, o restante entra no crédito rotativo. É um empréstimo automático, com juros que historicamente estão entre os maiores do sistema financeiro brasileiro. Além dos juros do rotativo, podem incidir multa por atraso, juros de mora e IOF.</p>\n<p>Uma lei federal limita o total de juros e encargos cobrados em dívidas de cartão a um múltiplo do valor original da dívida. Isso impede que a conta cresça sem limite, mas não torna o rotativo barato, e o custo final continua sendo muito alto.</p>\n<p>O pagamento mínimo da fatura é o que mais engana. Ele serve para evitar a inadimplência imediata, porém joga o restante no rotativo. Pagar só o mínimo mês após mês é uma das formas mais rápidas de transformar uma dívida pequena em um problema grande.</p>\n<h2>Passo a passo para sair do endividamento</h2>\n<ol>\n<li>Pare de usar o cartão enquanto monta o plano. Se necessário, guarde-o ou bloqueie o cartão virtual no aplicativo.</li>\n<li>Liste todas as dívidas, com valor, taxa de juros e prazo. A taxa mais alta merece prioridade.</li>\n<li>Calcule quanto sobra no orçamento depois das despesas essenciais. Esse valor será direcionado à dívida.</li>\n<li>Procure o banco e peça uma proposta de parcelamento da fatura ou de renegociação. Compare o custo mensal de juros com o do rotativo.</li>\n<li>Considere trocar a dívida cara por uma mais barata, como um empréstimo pessoal com juros menores ou o consignado, quando disponível. Calcule o custo efetivo total antes.</li>\n<li>Quando a fatura estiver zerada, volte a usar o cartão apenas para o que cabe no orçamento do mês.</li>\n</ol>\n<p>Existem dois métodos populares para organizar o pagamento. No método bola de neve, você quita primeiro a menor dívida, o que dá motivação com vitórias rápidas. No método avalanche, ataca-se primeiro a dívida com maior taxa, o que economiza mais dinheiro no final. Ambos funcionam, e o melhor é aquele que você consegue manter.</p>\n<h2>Parcelamento: aliado ou armadilha</h2>\n<p>Existem dois tipos de parcelamento. O parcelado sem juros, oferecido pela loja, divide o valor da compra sem acréscimo. Ele ocupa parte do limite e reduz o que você terá de pagar nos próximos meses, então vale somar todas as parcelas já assumidas antes de fazer uma nova compra. O parcelado com juros, feito pelo banco sobre a fatura, tem custo, que costuma ser menor que o do rotativo, mas ainda assim pesa.</p>\n<p>Uma boa prática é nunca comprometer mais de uma parcela razoável da renda com compras parceladas. Quando as parcelas somadas passam de 30% do salário, o orçamento fica engessado e qualquer imprevisto vira dívida.</p>\n<h2>Como usar o cartão a seu favor</h2>\n<ul>\n<li>Defina um limite pessoal menor que o limite do banco e acompanhe os gastos no aplicativo.</li>\n<li>Pague o valor total sempre que possível, de preferência com débito automático.</li>\n<li>Use o programa de pontos ou cashback apenas se isso não aumentar o seu consumo.</li>\n<li>Desconfie de anuidades altas. Muitos bancos isentam a cobrança quando o cliente atinge um gasto mensal mínimo, e há cartões sem anuidade.</li>\n<li>Confira a fatura todo mês. Cobranças desconhecidas devem ser contestadas pelo canal oficial do banco.</li>\n</ul>\n<p>Também ajuda concentrar as compras em um único cartão, o que facilita o controle. E, se você perceber que gasta mais com ele do que com dinheiro, vale tentar um período usando apenas débito ou Pix, até recuperar a noção do que cabe no orçamento.</p>\n<h2>Quando pedir ajuda</h2>\n<p>Se as dívidas já superam a capacidade de pagamento, procure orientação gratuita. O Procon da sua cidade atende casos de superendividamento, e há programas públicos de renegociação que aparecem periodicamente. Em caso de golpes ou cobranças indevidas, registre reclamação no canal de atendimento do banco e, se não houver solução, no Banco Central. Este texto tem caráter informativo e não substitui a orientação de um profissional.</p>\n<h2>Na prática</h2>\n<p>Se você está no rotativo, a prioridade zero é sair dele, nem que isso signifique trocar por uma dívida mais barata e parcelada. Cartão não é o vilão. O problema é pagar o mínimo mês após mês sem plano de saída.</p>\n<p>Uma conta simples ajuda a decidir: some o que você deve no cartão, o que consegue pagar por mês sem faltar comida na mesa e quanto tempo isso levaria para zerar a dívida. Se o prazo passa de um ano, vale pedir proposta de renegociação ainda este mês, antes que os encargos acumulados deixem a conta maior.</p>\n"
  },
  {
    id: 32,
    slug: "metodo-50-30-20-orcamento-pessoal",
    titulo: "Orçamento pessoal na prática: 50-30-20, envelopes e base zero",
    categoria: "Finanças",
    autor: "Redação Line Rede",
    tempo_leitura: 7,
    imagem_url: "/img/blog/capa-32.jpg",
    resumo: "Comparamos os métodos mais conhecidos de organização financeira e mostramos como adaptar cada um à realidade de quem tem renda apertada ou variável.",
    conteudo_parte1: "Orçamento não precisa de planilha gigante nem de abrir mão de tudo. Precisa de uma decisão antes de gastar: para onde vai cada parte do dinheiro. Os três métodos abaixo, cada um com seus defeitos, ajudam a tomar essa decisão.",
    conteudo_parte2: "A força do método é a simplicidade. Para quem ganha R$ 4.000 líquidos, o roteiro seria R$ 2.000 para necessidades, R$ 1.200 para desejos e R$ 800 para poupança. O limite aparece quando o custo de vida é alto. Em cidades onde só o aluguel consome 40% da renda, é comum que as necessidades passem de 50%. Nesse caso, a proporção pode virar 60-20-20 ou 70-20-10 até que a renda melhore. O importante é manter alguma fatia para o futuro, mesmo que pequena.",
    conteudo_parte3: "A vantagem é que o limite fica visível e concreto. A desvantagem é a rigidez: se o envelope do mercado esgota na terceira semana, é preciso remanejar de outra categoria, e isso exige disciplina para não virar uma bagunça.",
    conteudo_html: "<h2>Para onde foi o salário?</h2>\n<p>Todo fim de mês alguém faz essa pergunta olhando o extrato. A resposta quase nunca é uma compra grande. É o delivery de terça, a assinatura que ninguém usa, o café de todo dia.</p>\n<p>Orçamento não precisa de planilha gigante nem de abrir mão de tudo. Precisa de uma decisão antes de gastar: para onde vai cada parte do dinheiro. Os três métodos abaixo, cada um com seus defeitos, ajudam a tomar essa decisão.</p>\n<h2>Método 50-30-20</h2>\n<p>Popularizado pela professora e senadora americana Elizabeth Warren no livro All Your Worth, ele divide a renda líquida, isto é, o que cai na conta depois dos descontos, em três grupos.</p>\n<ul>\n<li>50% para necessidades: moradia, alimentação básica, transporte, saúde, contas fixas e parcelas de dívidas.</li>\n<li>30% para desejos: lazer, restaurantes, viagens, assinaturas e compras não essenciais.</li>\n<li>20% para o futuro: reserva de emergência, investimentos e pagamento extra de dívidas.</li>\n</ul>\n<p>A força do método é a simplicidade. Para quem ganha R$ 4.000 líquidos, o roteiro seria R$ 2.000 para necessidades, R$ 1.200 para desejos e R$ 800 para poupança. O limite aparece quando o custo de vida é alto. Em cidades onde só o aluguel consome 40% da renda, é comum que as necessidades passem de 50%. Nesse caso, a proporção pode virar 60-20-20 ou 70-20-10 até que a renda melhore. O importante é manter alguma fatia para o futuro, mesmo que pequena.</p>\n<h2>Método dos envelopes</h2>\n<p>Muito usado por quem tem dificuldade de controlar gastos do dia a dia, ele consiste em separar o dinheiro de cada categoria, como mercado, lazer e transporte, em envelopes. Quando o envelope esvazia, os gastos daquela categoria terminam até o mês seguinte. Era feito originalmente com dinheiro em espécie, mas hoje existe a versão digital, com contas ou \"cofrinhos\" em bancos digitais e aplicativos de controle.</p>\n<p>A vantagem é que o limite fica visível e concreto. A desvantagem é a rigidez: se o envelope do mercado esgota na terceira semana, é preciso remanejar de outra categoria, e isso exige disciplina para não virar uma bagunça.</p>\n<h2>Orçamento base zero</h2>\n<p>Nesse método, cada real recebe uma função antes do mês começar. A soma das receitas menos a soma das despesas planejadas, poupança incluída, deve ser igual a zero. Isso não significa gastar tudo; significa que nada fica sem destino. Quando sobra dinheiro no papel, ele vai para a reserva ou para quitar dívidas.</p>\n<p>O base zero dá mais controle e funciona bem para quem tem renda variável, porque o planejamento é refeito todo mês com os números reais. Em compensação, demanda mais tempo de acompanhamento, geralmente em torno de 20 a 30 minutos por semana.</p>\n<h2>Como montar o seu em quatro passos</h2>\n<ol>\n<li>Levante a renda líquida média dos últimos três meses. Se a renda varia, use o mês mais fraco como base e trate o excedente como bônus.</li>\n<li>Liste todas as despesas fixas e variáveis. O extrato do banco e a fatura do cartão mostram gastos que a memória esquece.</li>\n<li>Escolha um método e distribua os valores. Se estiver começando, o 50-30-20 é uma boa porta de entrada.</li>\n<li>Revise uma vez por semana, ajustando categorias. Ao final do mês, compare o planejado com o realizado e corrija as diferenças.</li>\n</ol>\n<p>Um truque que facilita é \"pagar-se primeiro\": no dia em que o salário entra, programe a transferência automática da parte da poupança. O que sobra é o valor disponível para gastar, e a chance de esquecer o objetivo diminui.</p>\n<h2>Gastos que costumam escapar do controle</h2>\n<ul>\n<li>Assinaturas e serviços recorrentes que já não são usados.</li>\n<li>Taxas de entrega e pequenas compras por aplicativo.</li>\n<li>Compras parceladas que ocupam o orçamento dos próximos meses.</li>\n<li>Despesas anuais, como IPVA, IPTU e material escolar. Divida o valor por doze e reserve mensalmente.</li>\n</ul>\n<p>Registrar esses itens mostra com clareza onde estão os pontos de corte mais fáceis. Cortar R$ 150 em assinaturas e delivery, por exemplo, já representa R$ 1.800 por ano para a reserva.</p>\n<h2>O que fazer quando a renda não fecha</h2>\n<p>Se mesmo depois dos ajustes o dinheiro não cobre o essencial, o foco precisa mudar de cortar para aumentar a renda: negociar contas, buscar trabalho extra, vender itens parados ou qualificar-se para uma função mais bem paga. O orçamento não resolve sozinho um problema de renda baixa, mas mostra com precisão onde agir. Com o hábito, planejar vira rotina e dá à pessoa o controle sobre as decisões financeiras.</p>\n<h2>Exemplo prático com uma renda de R$ 3.200</h2>\n<p>Imagine uma pessoa que recebe R$ 3.200 líquidos por mês, paga R$ 1.100 de aluguel e condomínio, gasta cerca de R$ 700 com mercado, R$ 250 com transporte e R$ 180 com contas de consumo e internet. Só essas despesas somam R$ 2.230, o que equivale a quase 70% da renda. Aplicar a regra 50-30-20 ao pé da letra seria irreal nesse caso, e o método precisa ser adaptado.</p>\n<p>Uma divisão possível seria 70% para necessidades, 20% para desejos e 10% para o futuro. Isso daria R$ 2.240 para o essencial, R$ 640 para lazer e R$ 320 para reserva. Se o mês seguinte trouxer uma renda extra de R$ 400, a recomendação é direcionar a maior parte dela para a poupança, e não para ampliar o padrão de consumo. Em seis meses, essa combinação de R$ 320 fixos mais extras ocasionais pode formar uma reserva superior a R$ 2.500, o que já protege contra imprevistos pequenos.</p>\n<p>O ponto central é que o orçamento deve refletir a vida real e ser revisado. Se algum grupo estourar de forma recorrente, é sinal de que a divisão original estava errada ou de que existe um gasto escondido que merece atenção.</p>\n<h2>Na prática</h2>\n<p>Entre os três métodos, o 50-30-20 costuma ser o melhor ponto de partida, e o base zero é o mais honesto para quem tem renda que oscila. Não existe método certo. Existe o que você ainda está usando daqui a três meses.</p>\n"
  },
  {
    id: 33,
    slug: "alimentacao-equilibrada-guia-alimentar-brasileiro",
    titulo: "Como montar um prato equilibrado: o que diz o Guia Alimentar brasileiro",
    categoria: "Saúde",
    autor: "Redação Line Rede",
    tempo_leitura: 7,
    imagem_url: "/img/blog/capa-33.jpg",
    resumo: "Alimentos in natura, processados e ultraprocessados: veja a lógica do Guia Alimentar do Ministério da Saúde e como aplicá-la na rotina da casa.",
    conteudo_parte1: "O Guia Alimentar para a População Brasileira, do Ministério da Saúde, aposta numa ideia bem menos glamourosa e mais útil: comer comida de verdade, cozinhar quando der e sentar para comer com alguém. Não pede contagem de caloria. Pede que você olhe o grau de processamento do que vai no prato.",
    conteudo_parte2: "A regra de ouro do guia é: faça de alimentos in natura ou minimamente processados a base da alimentação, use óleos, sal e açúcar em pequenas quantidades, limite os processados e evite os ultraprocessados.",
    conteudo_parte3: "Beber água ao longo do dia também faz diferença. Refrigerantes e sucos de caixinha entram na conta dos ultraprocessados e acrescentam açúcar sem saciar.",
    conteudo_html: "<h2>Esqueça a dieta da moda</h2>\n<p>Corta carboidrato, depois glúten, depois só come em oito horas do dia. Todo ano surge uma regra nova e, quase sempre, uma desistência no fim.</p>\n<p>O Guia Alimentar para a População Brasileira, do Ministério da Saúde, aposta numa ideia bem menos glamourosa e mais útil: comer comida de verdade, cozinhar quando der e sentar para comer com alguém. Não pede contagem de caloria. Pede que você olhe o grau de processamento do que vai no prato.</p>\n<h2>Os quatro grupos de alimentos</h2>\n<p>O guia usa a classificação conhecida como NOVA, que separa os alimentos de acordo com o tipo de processamento industrial.</p>\n<ul>\n<li><strong>In natura ou minimamente processados:</strong> frutas, legumes, verduras, ovos, leite, carnes frescas, grãos, feijões, raízes e tubérculos. Podem ser limpos, secos, congelados ou moídos, sem adição de substâncias.</li>\n<li><strong>Ingredientes culinários:</strong> óleos, gorduras, sal e açúcar. Servem para temperar e cozinhar e devem ser usados com moderação.</li>\n<li><strong>Processados:</strong> alimentos feitos com a adição de sal ou açúcar aos in natura, como conservas, queijos, pães simples e frutas em calda.</li>\n<li><strong>Ultraprocessados:</strong> formulações industriais com muitos ingredientes, como refrigerantes, salgadinhos de pacote, biscoitos recheados, macarrão instantâneo e embutidos. Contêm aditivos, como corantes e aromatizantes, e costumam ter muito açúcar, sal e gordura.</li>\n</ul>\n<p>A regra de ouro do guia é: faça de alimentos in natura ou minimamente processados a base da alimentação, use óleos, sal e açúcar em pequenas quantidades, limite os processados e evite os ultraprocessados.</p>\n<h2>Como montar o prato no dia a dia</h2>\n<p>Não é preciso pesar comida. Uma forma prática é olhar para o prato e distribuir os grupos visualmente.</p>\n<ol>\n<li>Metade do prato com verduras e legumes, de preferência de cores variadas.</li>\n<li>Um quarto com uma fonte de carboidrato integral ou pouco processada, como arroz, mandioca, batata, inhame ou macarrão.</li>\n<li>Um quarto com proteína: feijão, lentilha, ovos, peixe, frango ou carne. A combinação de arroz e feijão, tradicional no Brasil, é considerada uma das melhores do mundo do ponto de vista nutricional.</li>\n<li>Frutas na sobremesa ou nos lanches, no lugar de doces industrializados.</li>\n</ol>\n<p>Beber água ao longo do dia também faz diferença. Refrigerantes e sucos de caixinha entram na conta dos ultraprocessados e acrescentam açúcar sem saciar.</p>\n<h2>Dicas para o supermercado</h2>\n<ul>\n<li>Faça a lista antes de sair de casa e compre a maior parte nas seções de hortifrúti, açougue e grãos.</li>\n<li>Leia a lista de ingredientes. Quanto mais longa e cheia de nomes que você não reconhece na cozinha, mais processado é o produto.</li>\n<li>Prefira feiras e produtos da estação, que costumam custar menos e ter melhor sabor.</li>\n<li>Evite ir ao mercado com fome, porque isso aumenta as compras por impulso.</li>\n</ul>\n<p>Cozinhar em casa não exige tempo infinito. Preparar uma panela de feijão e uma de arroz no fim de semana, congelar porções e deixar legumes cortados em potes facilita as refeições da semana. Uma marmita bem montada costuma ser mais barata e mais nutritiva do que a refeição comprada pronta.</p>\n<h2>Mitos comuns sobre alimentação</h2>\n<ul>\n<li>\"Comer à noite engorda\": o que importa é o total consumido ao longo do dia, e não o horário em si.</li>\n<li>\"Alimentos light ou fit são sempre saudáveis\": muitos continuam ultraprocessados e podem ter outros aditivos.</li>\n<li>\"Frutas engordam por causa do açúcar\": o açúcar das frutas vem junto com fibras, água e vitaminas, e a mastigação aumenta a saciedade.</li>\n<li>\"Carboidrato é vilão\": o problema está nos refinados e açucarados em excesso, e não em raízes, grãos integrais e leguminosas.</li>\n</ul>\n<p>Cada pessoa tem necessidades diferentes, conforme idade, nível de atividade física e condições de saúde. Quem tem diabetes, hipertensão, doenças renais, alergias ou intolerâncias deve ter acompanhamento de médico ou nutricionista. Esses profissionais ajustam as orientações gerais ao seu caso, e muitas unidades básicas de saúde oferecem esse atendimento gratuitamente pelo SUS.</p>\n<h2>Comer também é um ato social</h2>\n<p>O guia valoriza o ambiente e a companhia. Comer devagar, em local tranquilo, sem tela ligada, ajuda a perceber a saciedade e reduz exageros. Dividir a mesa com a família ou os amigos reforça vínculos e transmite hábitos às crianças. Aos poucos, trocar um ultraprocessado por uma opção in natura por dia já gera efeito, porque a mudança sustentável acontece em passos pequenos e repetidos.</p>\n<h2>Um cardápio simples para uma semana corrida</h2>\n<p>Para tirar a teoria do papel, vale pensar em uma estrutura repetível, que dá pouco trabalho e deixa espaço para trocas. No café da manhã, uma combinação de fruta, pão simples ou tapioca com ovo, e café ou leite. No almoço e no jantar, o prato com arroz, feijão, uma proteína e bastante verdura, que pode variar entre carne, frango, peixe ou ovos ao longo da semana. Nos lanches, frutas, iogurte natural, castanhas ou um pão com queijo.</p>\n<p>Uma estratégia útil é cozinhar em lote no domingo: uma panela grande de feijão, arroz, uma proteína assada e legumes cozidos. Assim, as refeições de segunda a quinta ficam praticamente prontas, e a tentação de pedir comida de aplicativo diminui. Aos poucos, a rotina vai ficando natural, e os ultraprocessados passam a ser exceção em vez de regra.</p>\n<p>Também é razoável permitir refeições livres. Uma pizza com amigos ou um doce no aniversário não desfazem uma alimentação equilibrada. O que pesa é o padrão geral, repetido durante semanas e meses, e não um episódio isolado.</p>\n<h2>Na prática</h2>\n<p>Se der para fazer uma mudança só, troque os ultraprocessados do café da manhã e do lanche por comida simples, como pão, ovo, fruta e iogurte natural. É onde a maioria das pessoas ganha mais com menos esforço.</p>\n"
  },
  {
    id: 34,
    slug: "atividade-fisica-quanto-fazer-recomendacao-oms",
    titulo: "Quanto exercício é suficiente? O que as recomendações da OMS dizem",
    categoria: "Saúde",
    autor: "Redação Line Rede",
    tempo_leitura: 7,
    imagem_url: "/img/blog/capa-34.jpg",
    resumo: "Minutos por semana, intensidade, treino de força e dicas para quem está sedentário: um guia baseado nas diretrizes internacionais.",
    conteudo_parte1: "A Organização Mundial da Saúde dá uma resposta numérica para adultos, e ela é mais alcançável do que parece. Trinta minutos de caminhada rápida, cinco vezes por semana, já chegam perto da meta. O ponto mais importante da orientação, porém, é outro: qualquer movimento conta, e quem está parado ganha mais ao começar do que quem já treina ao ajustar detalhes.",
    conteudo_parte2: "Outra forma de medir é pela frequência cardíaca, que costuma ficar entre 50% e 70% da máxima na intensidade moderada e entre 70% e 85% na vigorosa. Um cálculo aproximado da frequência máxima é 220 menos a idade, embora seja só uma estimativa.",
    conteudo_parte3: "Uma sequência básica de 20 a 30 minutos, duas ou três vezes por semana, inclui o seguinte:",
    conteudo_html: "<h2>Quanto é o mínimo?</h2>\n<p>Antes de começar a treinar, quase todo mundo faz a mesma pergunta: quanto eu preciso fazer para valer a pena?</p>\n<p>A Organização Mundial da Saúde dá uma resposta numérica para adultos, e ela é mais alcançável do que parece. Trinta minutos de caminhada rápida, cinco vezes por semana, já chegam perto da meta. O ponto mais importante da orientação, porém, é outro: qualquer movimento conta, e quem está parado ganha mais ao começar do que quem já treina ao ajustar detalhes.</p>\n<h2>Intensidade moderada e vigorosa: como diferenciar</h2>\n<p>Há um teste simples, conhecido como \"teste da fala\". Na intensidade moderada, você respira mais rápido e consegue conversar, mas não cantar. Na vigorosa, falar frases completas exige esforço. Exemplos de atividade moderada incluem caminhada rápida, pedalar em ritmo tranquilo, dança e hidroginástica. Atividades vigorosas incluem corrida, natação intensa, pedalar em subidas e treinos intervalados.</p>\n<p>Outra forma de medir é pela frequência cardíaca, que costuma ficar entre 50% e 70% da máxima na intensidade moderada e entre 70% e 85% na vigorosa. Um cálculo aproximado da frequência máxima é 220 menos a idade, embora seja só uma estimativa.</p>\n<h2>O papel do treino de força</h2>\n<p>A musculação e os exercícios com o peso do corpo são importantes em todas as idades. A massa muscular ajuda a manter a glicemia sob controle, protege as articulações e a coluna e reduz o risco de quedas ao envelhecer. Não é preciso uma academia: agachamentos, flexões adaptadas, pranchas, avanços e exercícios com elásticos já cumprem a função.</p>\n<p>Uma sequência básica de 20 a 30 minutos, duas ou três vezes por semana, inclui o seguinte:</p>\n<ul>\n<li>Agachamento, para as pernas e glúteos.</li>\n<li>Flexão de braço, no chão ou apoiada na parede ou em uma bancada.</li>\n<li>Remada com elástico ou garrafas com água, para as costas.</li>\n<li>Prancha, para o abdômen e a estabilidade do tronco.</li>\n<li>Elevação de quadril, para a parte posterior das coxas.</li>\n</ul>\n<p>Comece com poucas repetições e aumente aos poucos. A técnica correta vale mais que a carga, e um profissional de educação física pode orientar a execução, principalmente no início.</p>\n<h2>Para quem está sedentário</h2>\n<p>O erro mais comum é tentar compensar anos parado em poucas semanas. Isso leva a dores, lesões e desistência. O caminho mais seguro é progressivo:</p>\n<ol>\n<li>Semana 1 e 2: caminhadas leves de 10 a 15 minutos, em três ou quatro dias.</li>\n<li>Semana 3 e 4: aumente para 20 a 30 minutos, com trechos de ritmo mais rápido.</li>\n<li>A partir do segundo mês: inclua dois dias de exercícios de força e procure chegar aos 150 minutos semanais.</li>\n</ol>\n<p>Pessoas com doenças cardíacas, hipertensão, diabetes, problemas articulares, gestantes e idosos devem conversar com um médico antes de iniciar um programa mais intenso. Dor no peito, falta de ar desproporcional, tontura ou desmaio durante o exercício exigem que você pare e procure atendimento.</p>\n<h2>Movimento no dia a dia também conta</h2>\n<p>Quem passa muitas horas sentado, no trabalho ou nos estudos, precisa de pausas. Levantar a cada 50 ou 60 minutos para andar um pouco, alongar ou subir uma escada reduz o tempo sedentário contínuo. Pequenas mudanças, como descer um ponto antes do ônibus, estacionar mais longe e fazer ligações caminhando, somam minutos ao longo da semana.</p>\n<ul>\n<li>Escolha uma atividade de que você goste, porque a constância pesa mais que a modalidade.</li>\n<li>Marque o treino na agenda, como se fosse um compromisso importante.</li>\n<li>Treinar com amigos ou em grupo aumenta a motivação.</li>\n<li>Descanse. O corpo se adapta durante a recuperação, e dormir bem faz parte do resultado.</li>\n</ul>\n<p>A atividade física regular está associada a menor risco de doenças cardiovasculares, diabetes tipo 2, alguns tipos de câncer e depressão, além de melhorar o sono e a disposição. Os números das diretrizes são uma referência, e o melhor plano é o que você consegue sustentar por meses e anos.</p>\n<h2>Exemplo de semana para iniciantes</h2>\n<p>Uma programação realista para quem está começando pode ser a seguinte. Na segunda-feira, caminhada rápida de 30 minutos. Na terça, 25 minutos de exercícios de força em casa, com agachamento, prancha e flexões adaptadas. Na quarta, descanso ativo, com alongamentos e uma caminhada leve de 15 minutos. Na quinta, 30 minutos de bicicleta ou dança. Na sexta, repetição do treino de força. No sábado, um passeio mais longo, de 40 a 60 minutos, em um parque ou praça. No domingo, descanso completo.</p>\n<p>Somando, são cerca de 170 minutos de atividade, o que já supera a meta mínima. À medida que o condicionamento melhora, é possível aumentar o tempo, adicionar trechos de corrida leve ou trocar a caminhada por esportes coletivos. O importante é acompanhar como o corpo reage: dor muscular tardia é normal nos primeiros dias, mas dor aguda nas articulações é sinal de que algo precisa ser ajustado.</p>\n<p>Uma dica adicional é registrar o que foi feito em um caderno ou aplicativo. Ver a sequência de dias cumpridos cria um incentivo para não quebrar a corrente, e os números ajudam a perceber a evolução ao longo dos meses.</p>\n<h2>Na prática</h2>\n<p>O melhor plano de treino é o que você cumpre. Se três caminhadas por semana são o que cabe hoje, comece por elas e aumente quando virarem rotina. Dor aguda ou mal-estar durante o exercício pedem que você pare e procure um médico.</p>\n"
  },
  {
    id: 35,
    slug: "saude-mental-estresse-ansiedade-quando-pedir-ajuda",
    titulo: "Estresse, ansiedade e saúde mental: sinais de alerta e onde buscar ajuda",
    categoria: "Saúde",
    autor: "Redação Line Rede",
    tempo_leitura: 8,
    imagem_url: "/img/blog/capa-35.jpg",
    resumo: "A diferença entre o cansaço comum e um quadro que precisa de acompanhamento, hábitos que ajudam no dia a dia e a rede de apoio gratuita no Brasil.",
    conteudo_parte1: "A diferença entre isso e um quadro que pede acompanhamento está na intensidade, na duração e no estrago que causa na rotina. Este texto ajuda a reconhecer os sinais e mostra onde buscar ajuda gratuita no Brasil. É informativo e não faz diagnóstico: quem faz é médico ou psicólogo.",
    conteudo_parte2: "Procure ajuda profissional se esses sinais persistirem por mais de duas semanas ou se estiverem prejudicando o seu dia a dia. Em caso de pensamentos de se machucar ou de acabar com a própria vida, busque apoio imediatamente.",
    conteudo_parte3: "Se você está preocupado com alguém próximo, ouça sem julgar, evite frases como \"isso é frescura\" ou \"é só pensar positivo\" e ajude a pessoa a procurar atendimento.",
    conteudo_html: "<h2>Cansaço ou algo mais?</h2>\n<p>Todo mundo tem semanas ruins. Prazo apertado, notícia pesada, sono ruim. O corpo reage com tensão e a cabeça fica acelerada.</p>\n<p>A diferença entre isso e um quadro que pede acompanhamento está na intensidade, na duração e no estrago que causa na rotina. Este texto ajuda a reconhecer os sinais e mostra onde buscar ajuda gratuita no Brasil. É informativo e não faz diagnóstico: quem faz é médico ou psicólogo.</p>\n<h2>Sinais que merecem atenção</h2>\n<p>Os sintomas variam de pessoa para pessoa, e vale observar o conjunto, a frequência e o impacto na rotina.</p>\n<h3>Sinais emocionais e de comportamento</h3>\n<ul>\n<li>Preocupação excessiva e difícil de controlar, na maior parte dos dias.</li>\n<li>Irritabilidade, desânimo ou sensação de vazio por longos períodos.</li>\n<li>Perda de interesse em atividades que antes davam prazer.</li>\n<li>Isolamento de amigos e familiares.</li>\n<li>Dificuldade de concentração e de tomar decisões.</li>\n</ul>\n<h3>Sinais físicos</h3>\n<ul>\n<li>Alterações de sono, como insônia ou excesso de sono.</li>\n<li>Tensão muscular, dores de cabeça frequentes e problemas de estômago.</li>\n<li>Palpitações, falta de ar e suor sem causa física aparente.</li>\n<li>Mudanças no apetite e no peso.</li>\n</ul>\n<p>Procure ajuda profissional se esses sinais persistirem por mais de duas semanas ou se estiverem prejudicando o seu dia a dia. Em caso de pensamentos de se machucar ou de acabar com a própria vida, busque apoio imediatamente.</p>\n<h2>Onde buscar ajuda no Brasil</h2>\n<p>Há diversas portas de entrada, muitas delas gratuitas.</p>\n<ul>\n<li><strong>Unidade Básica de Saúde (UBS):</strong> o atendimento inicial pelo SUS pode encaminhar para psicólogo, psiquiatra ou outros serviços.</li>\n<li><strong>CAPS (Centros de Atenção Psicossocial):</strong> serviços públicos para casos de sofrimento mental mais intenso, com equipe multiprofissional.</li>\n<li><strong>CVV (Centro de Valorização da Vida):</strong> apoio emocional e prevenção do suicídio, gratuito, pelo telefone 188, 24 horas por dia, além de chat e e-mail.</li>\n<li><strong>SAMU (192) e UPA:</strong> em situações de crise ou de risco imediato.</li>\n<li><strong>Clínicas-escola de universidades:</strong> muitas oferecem psicoterapia gratuita ou a preços sociais, com estudantes supervisionados.</li>\n</ul>\n<p>Se você está preocupado com alguém próximo, ouça sem julgar, evite frases como \"isso é frescura\" ou \"é só pensar positivo\" e ajude a pessoa a procurar atendimento.</p>\n<h2>Hábitos que ajudam no dia a dia</h2>\n<p>Mudar a rotina não substitui o tratamento quando ele é necessário, mas contribui muito para a saúde mental.</p>\n<ol>\n<li><strong>Durma em horários regulares.</strong> A privação de sono piora a ansiedade e o humor.</li>\n<li><strong>Movimente-se.</strong> Caminhadas, dança ou exercícios reduzem a tensão e melhoram a disposição.</li>\n<li><strong>Reduza estimulantes.</strong> Excesso de cafeína, bebidas energéticas e álcool pode agravar a agitação e atrapalhar o descanso.</li>\n<li><strong>Respire com atenção.</strong> Técnicas simples, como inspirar contando até quatro e expirar contando até seis, ativam o sistema que desacelera o corpo.</li>\n<li><strong>Limite as telas e as notícias.</strong> O consumo contínuo de informações negativas aumenta a sensação de alerta.</li>\n<li><strong>Mantenha vínculos.</strong> Conversar com amigos e familiares funciona como um amortecedor contra o estresse.</li>\n</ol>\n<p>Dividir as tarefas em partes menores e priorizar o que é mais importante também reduz a sensação de sobrecarga. Pausas curtas durante o expediente e limites claros entre trabalho e descanso evitam o desgaste que leva ao esgotamento profissional, conhecido como burnout.</p>\n<h2>Como funciona o tratamento</h2>\n<p>Os tratamentos mais comuns combinam psicoterapia, em especial a terapia cognitivo-comportamental, e, quando necessário, medicação prescrita por médico. A escolha depende do diagnóstico, da intensidade dos sintomas e da preferência do paciente. A melhora costuma ser gradual, e interromper o remédio por conta própria pode causar efeitos indesejados. Qualquer ajuste deve ser conversado com o profissional que acompanha o caso.</p>\n<p>Procurar ajuda é um sinal de cuidado consigo mesmo, e não de fraqueza. Quanto antes o sofrimento é tratado, mais simples tende a ser a recuperação.</p>\n<h2>Como conversar sobre o assunto no trabalho e em casa</h2>\n<p>Um dos obstáculos para quem sofre é o receio do julgamento. Em casa, comece escolhendo um momento tranquilo e use frases na primeira pessoa, como \"tenho me sentido muito sobrecarregado e quero buscar ajuda\". No trabalho, não há obrigação de dar detalhes de diagnóstico. Se for preciso afastamento, o médico emite um atestado, e o empregador tem o dever de manter o sigilo das informações de saúde.</p>\n<p>Empresas que cuidam do tema costumam adotar medidas simples: prazos realistas, pausas, flexibilidade de horários e canais para conversar com a liderança sem medo de retaliação. Se a sua empresa não faz isso, vale propor pequenas mudanças, como reuniões com horário definido e respeito ao horário de desconexão.</p>\n<h2>Cuidando de quem está ao seu lado</h2>\n<p>Muitas vezes, quem percebe primeiro que algo está errado é um amigo, colega ou familiar. Alguns comportamentos pedem atenção: alguém que se afasta, abandona compromissos, fala em desesperança ou muda bruscamente a rotina. O primeiro passo é demonstrar disponibilidade, perguntando de forma direta e calma como a pessoa está. Escutar sem interromper já alivia, e sugerir ajuda profissional deve ser feito com respeito, sem impor.</p>\n<p>Se houver risco imediato, não deixe a pessoa sozinha, retire objetos que possam causar dano e acione o SAMU (192) ou leve-a a uma UPA. O CVV (188) também orienta familiares que não sabem como agir. Cuidar de outra pessoa cansa, e quem acompanha o sofrimento alheio precisa de apoio e descanso também.</p>\n<h2>Na prática</h2>\n<p>Pedir ajuda cedo costuma encurtar o caminho. Se a dúvida é se \"já é hora\", a resposta mais segura é conversar com um profissional da UBS ou ligar para o CVV (188). Nenhum texto, este incluído, substitui essa conversa.</p>\n"
  },
  {
    id: 36,
    slug: "seguranca-digital-senhas-gerenciador-verificacao-duas-etapas",
    titulo: "Senhas fortes, gerenciador e verificação em duas etapas: o básico que evita invasões",
    categoria: "Tecnologia",
    autor: "Redação Line Rede",
    tempo_leitura: 7,
    imagem_url: "/img/blog/capa-36.jpg",
    resumo: "Como criar senhas que resistem a ataques, por que reutilizá-las é o maior erro e como ativar camadas extras de proteção nas contas mais importantes.",
    conteudo_parte1: "A maioria das invasões de conta não exige um gênio da computação. O criminoso pega e-mail e senha vazados de um site pequeno e testa em bancos, redes sociais e lojas, na esperança de que você tenha reaproveitado. Quase sempre alguém reaproveitou. Três hábitos baratos barram quase tudo isso: senhas longas e únicas, um gerenciador e a verificação em duas etapas.",
    conteudo_parte2: "Para as contas mais importantes, que são o e-mail principal, os aplicativos do banco e o gerenciador de senhas, a atenção deve ser máxima, porque quem controla o e-mail consegue redefinir as senhas de quase tudo.",
    conteudo_parte3: "Existem opções gratuitas e pagas, incluindo as integradas ao próprio navegador ou ao sistema do celular. Ao escolher, observe se o serviço é auditado, se funciona em todos os seus dispositivos e se permite exportar os dados. A senha mestra deve ser longa, memorizada e guardada em um local físico seguro, como um papel dentro de uma gaveta, caso você esqueça.",
    conteudo_html: "<h2>Sua senha provavelmente já vazou</h2>\n<p>Se você usa a mesma senha em mais de um site, vale assumir que ela já circula em alguma lista de vazamentos.</p>\n<p>A maioria das invasões de conta não exige um gênio da computação. O criminoso pega e-mail e senha vazados de um site pequeno e testa em bancos, redes sociais e lojas, na esperança de que você tenha reaproveitado. Quase sempre alguém reaproveitou. Três hábitos baratos barram quase tudo isso: senhas longas e únicas, um gerenciador e a verificação em duas etapas.</p>\n<h2>O que torna uma senha forte</h2>\n<p>O fator mais importante é o comprimento. Uma senha longa é muito mais difícil de adivinhar do que uma curta com símbolos aleatórios. Hoje, a recomendação de instituições como o NIST, órgão de padrões dos Estados Unidos, é priorizar frases longas e únicas, em vez de regras complicadas que forçam trocas frequentes.</p>\n<ul>\n<li>Use pelo menos 12 a 16 caracteres.</li>\n<li>Prefira uma frase de várias palavras sem ligação óbvia, como \"cadeira-azul-trem-quarta-limao\", em vez de uma palavra com número no final.</li>\n<li>Nunca use datas de aniversário, nomes de familiares, de times ou sequências como 123456.</li>\n<li>Não reutilize senhas. Cada conta precisa ter a sua própria.</li>\n</ul>\n<p>Para as contas mais importantes, que são o e-mail principal, os aplicativos do banco e o gerenciador de senhas, a atenção deve ser máxima, porque quem controla o e-mail consegue redefinir as senhas de quase tudo.</p>\n<h2>Gerenciadores de senhas</h2>\n<p>Memorizar dezenas de senhas longas e diferentes é impossível, e é por isso que existem os gerenciadores. Eles guardam as credenciais em um cofre criptografado, protegido por uma única senha mestra, e preenchem os campos automaticamente no navegador e no celular. Também geram senhas aleatórias fortes e avisam quando uma delas apareceu em vazamentos.</p>\n<p>Existem opções gratuitas e pagas, incluindo as integradas ao próprio navegador ou ao sistema do celular. Ao escolher, observe se o serviço é auditado, se funciona em todos os seus dispositivos e se permite exportar os dados. A senha mestra deve ser longa, memorizada e guardada em um local físico seguro, como um papel dentro de uma gaveta, caso você esqueça.</p>\n<h2>Verificação em duas etapas</h2>\n<p>A verificação em duas etapas, também chamada de autenticação de dois fatores ou 2FA, exige uma segunda prova de identidade além da senha. Mesmo que um criminoso descubra a sua senha, ele não consegue entrar sem esse segundo fator. Existem diferentes níveis de segurança:</p>\n<ol>\n<li><strong>Chaves de segurança físicas</strong> (padrão FIDO2): o método mais forte, resistente a phishing.</li>\n<li><strong>Aplicativos autenticadores</strong>, que geram códigos temporários no celular. São bastante seguros e gratuitos.</li>\n<li><strong>Notificações de confirmação</strong> no aplicativo da empresa, como as de bancos e do Google.</li>\n<li><strong>Código por SMS</strong>: melhor do que nada, mas mais vulnerável à troca fraudulenta de chip.</li>\n</ol>\n<p>Ative o 2FA primeiro no e-mail, depois nos bancos, nas redes sociais, no WhatsApp (que chama o recurso de confirmação em duas etapas) e nas contas de compras. Guarde os códigos de recuperação em um local seguro, fora do celular.</p>\n<h2>Hábitos que complementam a proteção</h2>\n<ul>\n<li>Desconfie de mensagens com urgência, ameaças ou promessas de prêmios. Na dúvida, entre no site oficial digitando o endereço, sem clicar no link recebido.</li>\n<li>Mantenha o sistema operacional, o navegador e os aplicativos atualizados, porque as atualizações corrigem falhas de segurança.</li>\n<li>Instale aplicativos apenas das lojas oficiais e revise as permissões que eles pedem.</li>\n<li>Use redes Wi-Fi públicas com cautela e evite acessar o banco nelas.</li>\n<li>Verifique se os seus dados vazaram em serviços como o Have I Been Pwned e troque as senhas afetadas.</li>\n</ul>\n<p>Se você suspeitar de invasão, troque imediatamente a senha da conta, encerre as sessões abertas em outros dispositivos, avise os contatos para não clicarem em mensagens suspeitas e, em caso de fraude financeira, procure o banco e registre um boletim de ocorrência.</p>\n<h2>Por onde começar hoje</h2>\n<p>Você não precisa fazer tudo de uma vez. Em meia hora, é possível instalar um gerenciador de senhas, trocar a senha do e-mail principal por uma frase longa e ativar o 2FA nessa conta. Nos dias seguintes, avance para o banco e as redes sociais. Esse pequeno esforço evita a grande maioria dos golpes que atingem pessoas comuns e dá muito mais tranquilidade no uso do dia a dia.</p>\n<h2>Golpes mais comuns e como reconhecê-los</h2>\n<p>Conhecer os golpes ajuda a evitá-los. No falso suporte, alguém liga ou envia mensagem dizendo ser do banco e pede códigos recebidos por SMS ou que você instale um aplicativo de acesso remoto. Nenhuma instituição legítima pede senhas, códigos ou a instalação de programas por telefone. No golpe do \"novo número\", o criminoso se passa por um parente e pede transferência urgente. A defesa é ligar para o número antigo ou para outro familiar antes de enviar dinheiro.</p>\n<p>Há ainda os links encurtados e QR Codes falsos, que levam a páginas de login clonadas. Antes de digitar a senha, observe o endereço na barra do navegador: domínios com letras trocadas, hifens estranhos ou terminações incomuns são sinais de alerta. Navegadores e gerenciadores de senhas ajudam, porque o gerenciador só preenche a senha no site verdadeiro, e a ausência do preenchimento automático já é um aviso.</p>\n<p>Desconfie de ofertas boas demais para ser verdade, como produtos muito abaixo do preço de mercado, vagas com ganhos altos sem exigência de experiência e promessas de lucro garantido em investimentos. Pesquise o nome da empresa, leia avaliações em sites independentes e confirme a existência do CNPJ antes de fornecer qualquer dado ou fazer pagamentos.</p>\n<h2>Na prática</h2>\n<p>Se só der tempo de fazer uma coisa hoje, ative a verificação em duas etapas no e-mail principal. Quem controla o e-mail controla a recuperação de quase todas as outras contas.</p>\n"
  },
  {
    id: 37,
    slug: "backup-3-2-1-como-proteger-fotos-e-documentos",
    titulo: "Backup 3-2-1: como proteger fotos, documentos e arquivos importantes",
    categoria: "Tecnologia",
    autor: "Redação Line Rede",
    tempo_leitura: 7,
    imagem_url: "/img/blog/capa-37.jpg",
    resumo: "Celular perdido, HD que falha ou ransomware: a regra 3-2-1 explica como manter cópias de segurança de verdade, com custo baixo e pouco trabalho.",
    conteudo_parte1: "Backup é aquela coisa que todo mundo promete fazer na semana que vem. Dá para resolver numa tarde, com uma regra simples que profissionais usam há anos: três cópias, duas mídias diferentes, uma delas fora de casa.",
    conteudo_parte2: "Com essa estrutura, a chance de perder tudo ao mesmo tempo é muito pequena. Muitos profissionais e empresas adotam a versão 3-2-1-1-0, que acrescenta uma cópia imutável ou desconectada da rede e a verificação periódica para garantir zero erros nos backups.",
    conteudo_parte3: "Mídias físicas têm vida útil. HDs externos costumam durar de três a cinco anos de uso regular, e pen drives são pouco confiáveis para armazenamento de longo prazo. Troque o equipamento preventivamente a cada quatro ou cinco anos e evite guardar tudo em um só dispositivo.",
    conteudo_html: "<h2>O celular caiu no vaso</h2>\n<p>É sempre o mesmo roteiro: o celular some ou o HD para de girar, e com ele vão as fotos do casamento, os documentos da casa e três anos de trabalho.</p>\n<p>Backup é aquela coisa que todo mundo promete fazer na semana que vem. Dá para resolver numa tarde, com uma regra simples que profissionais usam há anos: três cópias, duas mídias diferentes, uma delas fora de casa.</p>\n<h2>A regra 3-2-1</h2>\n<p>Popularizada pelo fotógrafo americano Peter Krogh, a regra 3-2-1 é a referência mais usada para organizar cópias de segurança e cabe em uma frase.</p>\n<ul>\n<li><strong>3 cópias</strong> dos dados: o original e dois backups.</li>\n<li><strong>2 tipos de mídia diferentes</strong>: por exemplo, o computador, um HD externo e a nuvem.</li>\n<li><strong>1 cópia fora do local</strong>: na nuvem ou na casa de um parente, para sobreviver a incêndios, enchentes e roubos.</li>\n</ul>\n<p>Com essa estrutura, a chance de perder tudo ao mesmo tempo é muito pequena. Muitos profissionais e empresas adotam a versão 3-2-1-1-0, que acrescenta uma cópia imutável ou desconectada da rede e a verificação periódica para garantir zero erros nos backups.</p>\n<h2>Montando o backup doméstico passo a passo</h2>\n<ol>\n<li><strong>Liste o que importa.</strong> Fotos e vídeos, documentos pessoais escaneados, declarações de imposto, trabalhos, projetos e arquivos de contabilidade. Programas e sistema operacional podem ser reinstalados e geralmente ficam de fora.</li>\n<li><strong>Escolha uma cópia local.</strong> Um HD externo ou SSD portátil é suficiente. Ferramentas nativas, como o Histórico de Arquivos do Windows e o Time Machine do macOS, automatizam o processo.</li>\n<li><strong>Escolha uma cópia na nuvem.</strong> Serviços como Google Drive, OneDrive, iCloud e outros oferecem armazenamento gratuito limitado e planos pagos mensais. Ative a criptografia ou proteja a conta com verificação em duas etapas.</li>\n<li><strong>Automatize.</strong> O melhor backup é o que acontece sozinho, sem depender da memória. Programe execuções semanais ou diárias.</li>\n<li><strong>Teste a restauração.</strong> Uma vez por trimestre, tente recuperar alguns arquivos para confirmar que a cópia está íntegra.</li>\n</ol>\n<p>No celular, ative o backup automático de fotos do serviço do seu sistema e exporte periodicamente as conversas importantes do WhatsApp. Anote também onde ficam os códigos de recuperação das contas, já que perder o celular sem eles pode significar perder o acesso a muitos serviços.</p>\n<h2>Cuidados com HDs, SSDs e pen drives</h2>\n<p>Mídias físicas têm vida útil. HDs externos costumam durar de três a cinco anos de uso regular, e pen drives são pouco confiáveis para armazenamento de longo prazo. Troque o equipamento preventivamente a cada quatro ou cinco anos e evite guardar tudo em um só dispositivo.</p>\n<ul>\n<li>Guarde o HD em local seco, longe de campos magnéticos fortes e de quedas.</li>\n<li>Desconecte o disco depois do backup, para protegê-lo de picos de energia e de ransomware.</li>\n<li>Use a opção \"ejetar com segurança\" antes de remover o cabo.</li>\n<li>Rotule a mídia com a data do último backup.</li>\n</ul>\n<p>Programas de ransomware sequestram arquivos pedindo resgate, e uma cópia desconectada do computador é a melhor proteção contra esse tipo de golpe. Pagar o resgate não garante a devolução dos dados.</p>\n<h2>Quanto custa e como organizar</h2>\n<p>Um HD externo de 1 TB ou 2 TB custa de algumas centenas de reais, e os planos de nuvem com 100 GB a 2 TB costumam ficar na faixa de dez a cem reais por mês, dependendo do serviço. Para a maioria das famílias, o conjunto HD mais nuvem resolve. Organize os arquivos em pastas por ano e tema, e use nomes claros, como \"AAAA-MM-viagem-bahia\". Isso facilita a busca e evita duplicatas.</p>\n<p>Se você trabalha com clientes ou tem um pequeno negócio, o cuidado é maior. Dados de terceiros estão sujeitos à Lei Geral de Proteção de Dados, a LGPD, e vazamentos podem gerar responsabilidades. Nesse caso, considere soluções profissionais de backup com criptografia e registro de acesso.</p>\n<h2>Uma rotina simples para começar hoje</h2>\n<p>Reserve uma tarde para configurar tudo uma única vez. Ative o backup automático de fotos do celular, conecte o HD externo e configure o histórico de arquivos do computador, escolha um serviço de nuvem e envie as pastas mais importantes. Depois, marque no calendário uma revisão a cada três meses. Com esse hábito, a perda de um aparelho deixa de ser uma tragédia e vira apenas um incômodo.</p>\n<h2>Como recuperar arquivos quando algo dá errado</h2>\n<p>Saber restaurar é tão importante quanto fazer a cópia. Se um arquivo sumiu, comece pela lixeira do sistema e pela lixeira da nuvem, que costuma guardar itens apagados por 30 dias ou mais. Serviços como Google Drive e OneDrive mantêm histórico de versões, o que permite voltar um documento ao estado de ontem ou da semana passada, útil quando um arquivo foi sobrescrito por engano.</p>\n<p>Se o computador quebrou, conecte o HD externo em outra máquina e copie as pastas necessárias. Em caso de falha do disco, evite continuar ligando o equipamento, porque isso pode piorar o dano. Serviços profissionais de recuperação de dados conseguem salvar informações em casos graves, mas costumam ser caros e não oferecem garantia de sucesso, o que reforça o valor de ter backups desde o início.</p>\n<h2>Na prática</h2>\n<p>Faça o primeiro backup hoje, mesmo imperfeito. Uma cópia incompleta salva mais coisa do que o backup perfeito que fica para a semana que vem.</p>\n"
  },
  {
    id: 38,
    slug: "wifi-lento-como-melhorar-o-sinal-em-casa",
    titulo: "Wi-Fi lento em casa? Como funciona o sinal e o que fazer para melhorar",
    categoria: "Tecnologia",
    autor: "Redação Line Rede",
    tempo_leitura: 7,
    imagem_url: "/img/blog/capa-38.jpg",
    resumo: "Diferença entre 2,4 GHz e 5 GHz, posição do roteador, canais, Wi-Fi 6 e quando vale a pena trocar o equipamento ou instalar um sistema mesh.",
    conteudo_parte1: "A velocidade do plano vale para o cabo que chega ao roteador. Dali em diante, o sinal viaja pelo ar, atravessa parede, disputa canal com a rede do vizinho e perde força a cada metro. Por isso o teste correto é feito com cabo. Se por cabo está tudo bem, o problema está dentro de casa, e muitas vezes se resolve sem gastar nada.",
    conteudo_parte2: "A regra prática é conectar à rede de 5 GHz os aparelhos que ficam perto do roteador e exigem velocidade, como TV de streaming, notebook e consoles, e deixar a de 2,4 GHz para lâmpadas inteligentes, câmeras e outros dispositivos que precisam apenas de estabilidade e alcance. Roteadores recentes com Wi-Fi 6 também podem operar na faixa de 6 GHz, no caso do Wi-Fi 6E, que oferece ainda mais capacidade.",
    conteudo_parte3: "Em prédios, dezenas de redes disputam o mesmo espaço. Cada rede Wi-Fi usa um canal, e quando muitas ficam no mesmo, a velocidade cai. Aplicativos gratuitos de análise de Wi-Fi mostram quais canais estão congestionados. Na faixa de 2,4 GHz, os canais 1, 6 e 11 são os que não se sobrepõem. Na de 5 GHz, há muito mais opções, e deixar a configuração em \"automático\" costuma funcionar bem.",
    conteudo_html: "<h2>Contratei 500 mega e meu celular pega 50</h2>\n<p>A reclamação é comum, e quase sempre o provedor não é o culpado.</p>\n<p>A velocidade do plano vale para o cabo que chega ao roteador. Dali em diante, o sinal viaja pelo ar, atravessa parede, disputa canal com a rede do vizinho e perde força a cada metro. Por isso o teste correto é feito com cabo. Se por cabo está tudo bem, o problema está dentro de casa, e muitas vezes se resolve sem gastar nada.</p>\n<h2>2,4 GHz e 5 GHz: qual a diferença</h2>\n<p>Os roteadores modernos transmitem em duas faixas de frequência, e entender a diferença ajuda a escolher a melhor conexão para cada aparelho.</p>\n<ul>\n<li><strong>2,4 GHz:</strong> alcança distâncias maiores e atravessa melhor as paredes, porém é mais lenta e muito mais sujeita a interferência de micro-ondas, babás eletrônicas, dispositivos Bluetooth e redes dos vizinhos.</li>\n<li><strong>5 GHz:</strong> entrega velocidades bem maiores e sofre menos interferência, mas o alcance é menor e as paredes bloqueiam mais.</li>\n</ul>\n<p>A regra prática é conectar à rede de 5 GHz os aparelhos que ficam perto do roteador e exigem velocidade, como TV de streaming, notebook e consoles, e deixar a de 2,4 GHz para lâmpadas inteligentes, câmeras e outros dispositivos que precisam apenas de estabilidade e alcance. Roteadores recentes com Wi-Fi 6 também podem operar na faixa de 6 GHz, no caso do Wi-Fi 6E, que oferece ainda mais capacidade.</p>\n<h2>Posição do roteador: o ajuste mais barato</h2>\n<ol>\n<li>Coloque o roteador em um ponto central da casa, e não no canto ou dentro de um armário.</li>\n<li>Deixe-o elevado, em uma prateleira ou mesa, e não no chão.</li>\n<li>Afaste-o de espelhos, aquários, micro-ondas, telefones sem fio e grandes objetos de metal.</li>\n<li>Oriente as antenas, quando houver, uma na vertical e outra na horizontal, para cobrir diferentes ângulos.</li>\n<li>Evite colocá-lo junto de muitos cabos e aparelhos eletrônicos.</li>\n</ol>\n<p>Paredes de concreto e lajes reduzem bastante o sinal. Se o roteador ficar em um cômodo de fundo, o quarto no outro extremo terá sinal fraco, mesmo com uma boa internet contratada.</p>\n<h2>Canais, interferência e configurações</h2>\n<p>Em prédios, dezenas de redes disputam o mesmo espaço. Cada rede Wi-Fi usa um canal, e quando muitas ficam no mesmo, a velocidade cai. Aplicativos gratuitos de análise de Wi-Fi mostram quais canais estão congestionados. Na faixa de 2,4 GHz, os canais 1, 6 e 11 são os que não se sobrepõem. Na de 5 GHz, há muito mais opções, e deixar a configuração em \"automático\" costuma funcionar bem.</p>\n<ul>\n<li>Reinicie o roteador de vez em quando para limpar a memória e renovar a conexão.</li>\n<li>Atualize o firmware, que corrige falhas e melhora a estabilidade.</li>\n<li>Troque a senha padrão por uma forte e use criptografia WPA2 ou WPA3. Redes abertas ou com WPA antigo permitem que vizinhos usem a sua conexão.</li>\n<li>Verifique se há muitos dispositivos ligados ao mesmo tempo, porque cada aparelho divide a capacidade.</li>\n</ul>\n<p>Ativar a função QoS, quando disponível, permite priorizar videochamadas e jogos em relação a downloads pesados.</p>\n<h2>Quando comprar equipamento novo</h2>\n<p>Se o roteador tem mais de cinco anos, ele provavelmente usa padrões antigos, como o Wi-Fi 4, que não aproveitam planos de fibra mais rápidos. Equipamentos com Wi-Fi 6 lidam melhor com vários aparelhos simultâneos, e os de Wi-Fi 7, mais recentes, ainda são mais caros e fazem mais sentido para usos intensos.</p>\n<p>Em casas grandes, com mais de um andar ou paredes grossas, um único roteador raramente cobre tudo. Há três soluções comuns. Repetidores são baratos, mas reduzem a velocidade pela metade. Sistemas mesh, com várias unidades que formam uma única rede, entregam cobertura uniforme e troca automática de ponto, e são a melhor opção para residências extensas. Já os pontos de acesso ligados por cabo oferecem a melhor performance, mas exigem passar fios pela casa.</p>\n<p>Para aparelhos fixos, como TV, computador de mesa e console, o cabo de rede continua sendo a escolha mais estável e rápida, sem competir com o resto do Wi-Fi.</p>\n<h2>Passo a passo para diagnosticar</h2>\n<p>Comece fazendo o teste de velocidade por cabo. Depois repita por Wi-Fi perto do roteador e em outros cômodos. Se o desempenho cair só longe, o problema é cobertura. Se cair em todos os lugares, mude de canal, atualize o equipamento e verifique se há muitos aparelhos conectados. Se mesmo assim a velocidade estiver abaixo do contratado no cabo, reúna os resultados e abra um chamado com o provedor. Se o atendimento não resolver, é possível reclamar na Anatel, que regula o serviço de banda larga no Brasil.</p>\n<h2>Sinais de que o problema é o aparelho, e não a rede</h2>\n<p>Às vezes o Wi-Fi está bom e o culpado é o dispositivo. Celulares e notebooks antigos suportam apenas padrões mais lentos e não enxergam a faixa de 5 GHz. Se somente um aparelho está lento enquanto os demais funcionam bem, teste desligar e ligar o Wi-Fi dele, esquecer a rede e reconectar, ou atualizar o sistema. Em computadores, o driver da placa de rede desatualizado também causa quedas e lentidão.</p>\n<p>Outro ponto é o consumo em segundo plano. Atualizações automáticas de jogos, backups em nuvem e downloads de aplicativos podem ocupar a conexão sem que você perceba. Verifique o que está rodando e programe esses processos para horários em que ninguém usa a internet. Seguindo essas dicas, a maioria das residências consegue melhorar a velocidade e a estabilidade sem trocar de plano.</p>\n<h2>Na prática</h2>\n<p>Antes de comprar um roteador novo, mude o aparelho de lugar e teste a rede de 5 GHz. É de graça e resolve mais casos do que parece. Troque o equipamento só quando o diagnóstico mostrar que o problema é o aparelho ou o tamanho da casa.</p>\n"
  },
  {
    id: 39,
    slug: "tecnica-pomodoro-blocos-de-foco-como-aplicar",
    titulo: "Técnica Pomodoro e blocos de foco: como trabalhar melhor com intervalos",
    categoria: "Produtividade",
    autor: "Redação Line Rede",
    tempo_leitura: 7,
    imagem_url: "/img/blog/capa-39.jpg",
    resumo: "Origem do método, como adaptar os 25 minutos à sua rotina, o que fazer com interrupções e quando o Pomodoro não é a melhor ferramenta.",
    conteudo_parte1: "Na Itália do fim dos anos 1980, Francesco Cirillo fez um acordo consigo mesmo: 25 minutos numa única tarefa, sem desvios, e só depois um descanso. Deu certo, a ideia se espalhou, e hoje o Pomodoro é usado por programadores, estudantes e escritores. Funciona, mas não para todo mundo nem para toda tarefa, e vale saber quando adaptar.",
    conteudo_parte2: "Há razões ligadas ao funcionamento da atenção. A concentração profunda cansa, e pausas regulares ajudam a manter o desempenho. A cobrança de um prazo curto também cria urgência e diminui a vontade de checar o celular. Pesquisas sobre atenção mostram também que mudar de tarefa com frequência gera um custo mental, já que o cérebro leva alguns minutos para voltar ao nível de foco anterior. Proteger o bloco de interrupções tem, portanto, um efeito prático.",
    conteudo_parte3: "No método original, existem duas estratégias para as interrupções, que podem ser internas, como a vontade de olhar o celular, ou externas, como colegas e mensagens.",
    conteudo_html: "<h2>Vinte e cinco minutos e um tomate</h2>\n<p>O método de concentração mais famoso do mundo nasceu de um estudante que não conseguia estudar e de um cronômetro de cozinha em formato de tomate.</p>\n<p>Na Itália do fim dos anos 1980, Francesco Cirillo fez um acordo consigo mesmo: 25 minutos numa única tarefa, sem desvios, e só depois um descanso. Deu certo, a ideia se espalhou, e hoje o Pomodoro é usado por programadores, estudantes e escritores. Funciona, mas não para todo mundo nem para toda tarefa, e vale saber quando adaptar.</p>\n<h2>O ciclo básico</h2>\n<ol>\n<li>Escolha uma tarefa específica. \"Estudar\" é vago demais; \"resolver 10 exercícios de matemática\" é concreto.</li>\n<li>Programe um cronômetro para 25 minutos.</li>\n<li>Trabalhe apenas nessa tarefa, sem verificar mensagens ou redes sociais.</li>\n<li>Quando o tempo acabar, faça uma pausa de 5 minutos. Levante, beba água, alongue-se e evite telas.</li>\n<li>A cada quatro ciclos, faça uma pausa mais longa, de 15 a 30 minutos.</li>\n</ol>\n<p>Cada ciclo completo é chamado de pomodoro. Anotar quantos você completou no dia ajuda a perceber o ritmo real de trabalho e a estimar o tempo que projetos futuros vão exigir.</p>\n<h2>Por que funciona</h2>\n<p>Há razões ligadas ao funcionamento da atenção. A concentração profunda cansa, e pausas regulares ajudam a manter o desempenho. A cobrança de um prazo curto também cria urgência e diminui a vontade de checar o celular. Pesquisas sobre atenção mostram também que mudar de tarefa com frequência gera um custo mental, já que o cérebro leva alguns minutos para voltar ao nível de foco anterior. Proteger o bloco de interrupções tem, portanto, um efeito prático.</p>\n<p>Outro ponto é a sensação de progresso. Ao concluir ciclos, você vê o trabalho avançando, o que alimenta a motivação.</p>\n<h2>Como lidar com interrupções</h2>\n<p>No método original, existem duas estratégias para as interrupções, que podem ser internas, como a vontade de olhar o celular, ou externas, como colegas e mensagens.</p>\n<ul>\n<li><strong>Interrupções internas:</strong> anote a ideia ou a vontade em um papel ao lado e volte à tarefa. Você resolverá isso na pausa.</li>\n<li><strong>Interrupções externas:</strong> avise que está em um bloco de foco e que responderá em alguns minutos. Se algo urgente exigir atenção imediata, anule o pomodoro e recomece depois.</li>\n<li>Coloque o celular no modo \"não perturbe\" ou em outro cômodo durante o bloco.</li>\n<li>Feche abas e programas que não são necessários para a tarefa.</li>\n</ul>\n<p>Para quem trabalha em equipe, combinar horários de foco coletivos reduz a quantidade de interrupções. Algumas empresas reservam períodos da manhã sem reuniões para que as pessoas avancem nas tarefas que exigem concentração.</p>\n<h2>Adaptando os tempos</h2>\n<p>Os 25 minutos são uma sugestão, e não uma lei. Tarefas criativas ou de programação podem pedir blocos de 50 minutos com pausas de 10. Para quem está começando e tem muita dificuldade de concentração, 15 minutos de foco com 3 de pausa já é um bom início. O importante é que o bloco seja desafiador, mas possível de cumprir, e que a pausa seja de fato uma pausa.</p>\n<ul>\n<li>Tarefas repetitivas, como responder e-mails, funcionam bem em blocos curtos.</li>\n<li>Escrita e estudo profundo costumam render mais em blocos de 45 a 90 minutos.</li>\n<li>Se você entrou em um estado de concentração intensa, não é obrigatório parar no segundo exato. Termine a ideia e depois faça a pausa.</li>\n</ul>\n<h2>Quando o Pomodoro não ajuda</h2>\n<p>O método tem limitações. Trabalhos que dependem de atendimento imediato, como suporte ao cliente e plantões, não permitem blocos fechados. Atividades em grupo, como ensaios e aulas, também seguem outros ritmos. E quem tem transtornos de atenção pode precisar de adaptações específicas, com orientação profissional.</p>\n<p>Também é preciso cuidado para não transformar a técnica em mais uma fonte de pressão. Se o cronômetro causa ansiedade, experimente uma versão flexível, definindo apenas a tarefa do bloco e usando o timer como referência.</p>\n<h2>Montando a sua rotina</h2>\n<p>Comece pela manhã, quando a energia costuma ser maior, com dois ou três pomodoros dedicados à tarefa mais importante do dia. Deixe tarefas administrativas para os horários de menor disposição. No fim do dia, registre quantos ciclos completou e o que ficou pendente para planejar o dia seguinte. Em duas semanas de prática, a maioria das pessoas já percebe mais clareza sobre o próprio ritmo e mais facilidade para começar o que estava sendo adiado.</p>\n<h2>Ferramentas e hábitos de apoio</h2>\n<p>Não é preciso comprar nada para aplicar o método: o cronômetro do celular ou do computador basta. Quem prefere recursos extras pode usar aplicativos gratuitos de Pomodoro, que registram os ciclos e geram relatórios semanais. Outra opção é usar um cronômetro físico, que ajuda a deixar o celular longe e reduz distrações. Alguns usuários gostam de combinar o método com música instrumental ou ruído branco, o que pode ajudar a bloquear sons do ambiente.</p>\n<p>Prepare o ambiente antes de começar o bloco. Deixe água por perto, feche janelas desnecessárias no computador e tenha à mão tudo o que a tarefa exigir, como documentos, links e anotações. Isso evita que a interrupção venha da própria busca por materiais. Ao terminar o dia, olhe para os pomodoros registrados e pergunte-se o que atrapalhou e o que funcionou. Pequenos ajustes feitos semana a semana tornam o método cada vez mais eficiente para a sua realidade.</p>\n<h2>Na prática</h2>\n<p>O Pomodoro funciona melhor como ponto de partida do que como regra. Teste por duas semanas, anote o que atrapalhou e ajuste os tempos. Se o cronômetro virar fonte de ansiedade, abandone sem culpa.</p>\n"
  },
  {
    id: 40,
    slug: "matriz-de-eisenhower-como-priorizar-tarefas",
    titulo: "Matriz de Eisenhower: como separar o urgente do importante",
    categoria: "Produtividade",
    autor: "Redação Line Rede",
    tempo_leitura: 7,
    imagem_url: "/img/blog/capa-40.jpg",
    resumo: "A ferramenta atribuída ao presidente americano ajuda a decidir o que fazer agora, o que agendar, o que delegar e o que eliminar da lista.",
    conteudo_parte1: "A matriz de Eisenhower é um jeito de separar o que grita do que pesa. Em vez de uma lista única, você divide as tarefas em quatro caixas, de acordo com urgência e importância. Parece simples demais, e é, mas muda a forma como você decide o que fazer primeiro.",
    conteudo_parte2: "Sem revisão semanal, a matriz perde o efeito. Todo domingo ou segunda cedo, dez minutos para reclassificar a lista já evitam que tarefas importantes sejam esquecidas.",
    conteudo_parte3: "No fim da semana, ela terá entregue o que era crítico e ainda avançado em algo que melhora a sua carreira, algo que o dia a dia comum dificilmente permitiria.",
    conteudo_html: "<h2>Tudo parece urgente</h2>\n<p>Chega mensagem, chega e-mail, chega alguém na sua mesa. Quando você percebe, o dia acabou e o que realmente importava continua parado.</p>\n<p>A matriz de Eisenhower é um jeito de separar o que grita do que pesa. Em vez de uma lista única, você divide as tarefas em quatro caixas, de acordo com urgência e importância. Parece simples demais, e é, mas muda a forma como você decide o que fazer primeiro.</p>\n<h2>Os quatro quadrantes</h2>\n<ul>\n<li><strong>Quadrante 1, urgente e importante:</strong> faça agora. Exemplos: entregar um relatório que vence hoje, resolver uma emergência de saúde, pagar uma conta com vencimento no dia.</li>\n<li><strong>Quadrante 2, importante e não urgente:</strong> agende. Exemplos: estudar para uma certificação, praticar exercícios, planejar as finanças, conversar com a família, fazer manutenção do carro.</li>\n<li><strong>Quadrante 3, urgente e não importante:</strong> delegue ou reduza. Exemplos: algumas mensagens, certos e-mails, pedidos de colegas que não dependem de você.</li>\n<li><strong>Quadrante 4, nem urgente nem importante:</strong> elimine. Exemplos: rolagem infinita em redes sociais, reuniões sem pauta, tarefas que ninguém precisa.</li>\n</ul>\n<p>O quadrante 2 é onde o crescimento acontece. Tarefas desse tipo não têm prazo próximo e, por isso, são empurradas. Mas, quando ignoradas por muito tempo, viram crises do quadrante 1. Um exemplo clássico é a saúde: exames e atividade física parecem adiáveis até que surge um problema que exige atenção imediata.</p>\n<h2>Como usar na prática</h2>\n<ol>\n<li>Liste tudo o que precisa fazer na semana, sem filtrar.</li>\n<li>Desenhe um quadrado dividido em quatro partes e distribua as tarefas.</li>\n<li>Comece pelo quadrante 1 e conclua o que é crítico.</li>\n<li>Reserve blocos fixos na agenda para o quadrante 2, de preferência no horário em que você rende mais.</li>\n<li>Para o quadrante 3, avalie se alguém pode assumir a tarefa, se ela pode ser automatizada ou se pode ser feita de forma mais rápida.</li>\n<li>Elimine ou adie conscientemente o quadrante 4.</li>\n</ol>\n<p>Sem revisão semanal, a matriz perde o efeito. Todo domingo ou segunda cedo, dez minutos para reclassificar a lista já evitam que tarefas importantes sejam esquecidas.</p>\n<h2>Exemplo de um dia de trabalho</h2>\n<p>Imagine uma analista que acorda com 30 mensagens, uma reunião às 10h, um relatório com prazo para o fim do dia, um curso de Excel que ela quer começar e a vontade de olhar as redes sociais. Aplicando a matriz, ela termina primeiro o relatório, que é urgente e importante. Reserva 30 minutos após o almoço para começar o curso, um item do quadrante 2. Pede a um colega que responda as mensagens que não dependem dela, o quadrante 3, e deixa as redes sociais para o intervalo, o quadrante 4.</p>\n<p>No fim da semana, ela terá entregue o que era crítico e ainda avançado em algo que melhora a sua carreira, algo que o dia a dia comum dificilmente permitiria.</p>\n<h2>Erros frequentes</h2>\n<ul>\n<li>Classificar tudo como urgente e importante, o que anula o efeito da ferramenta.</li>\n<li>Reservar o quadrante 2 só para quando \"sobrar tempo\". Sem agenda, ele nunca acontece.</li>\n<li>Dizer sim a todos os pedidos de terceiros e deixar as próprias metas para depois.</li>\n<li>Montar listas gigantes. Escolha de uma a três prioridades por dia.</li>\n</ul>\n<p>Aprender a dizer não de forma educada também faz parte do processo. Explique que está concentrado em outra prioridade e proponha um prazo alternativo, sem se justificar em excesso.</p>\n<h2>Limites do método</h2>\n<p>A matriz é simples e não considera o esforço de cada tarefa, nem as dependências entre elas. Em projetos grandes, ela funciona melhor combinada com outras ferramentas, como listas por projeto e calendários. Ainda assim, é um excelente ponto de partida para quem se sente sobrecarregado e quer recuperar o controle do tempo e dedicar energia ao que realmente importa.</p>\n<h2>Aplicando a matriz fora do trabalho</h2>\n<p>A ferramenta também funciona na vida pessoal. Um estudante pode usá-la para organizar entregas de faculdade, estudo para provas e tempo livre. Uma família pode listar compromissos domésticos, como contas, manutenção da casa e consultas médicas, separando o que precisa ser feito hoje do que pode ser planejado. No orçamento, os gastos fixos essenciais entram no quadrante 1, a reserva de emergência e o investimento no quadrante 2, e as compras por impulso no quadrante 4.</p>\n<p>Uma pergunta que ajuda na classificação é: se eu não fizer isso, o que acontece e quando? Se a resposta for \"algo ruim, e logo\", o item é urgente. Se for \"perco uma oportunidade importante com o tempo\", é importante. Se a resposta for \"quase nada\", provavelmente pode sair da lista. Fazer esse exercício com frequência treina o olhar para as prioridades e reduz a sensação constante de estar correndo atrás do prejuízo.</p>\n<h2>Na prática</h2>\n<p>O valor da matriz está no hábito de perguntar \"isso é urgente ou importante?\" antes de agir. Dez minutos no começo da semana para classificar a lista já fazem diferença, e o que cai no quadrante 2 precisa de horário marcado na agenda.</p>\n"
  },
  {
    id: 41,
    slug: "gtd-organizar-tarefas-caixa-de-entrada",
    titulo: "GTD na prática: como esvaziar a cabeça e organizar tarefas, e-mails e ideias",
    categoria: "Produtividade",
    autor: "Redação Line Rede",
    tempo_leitura: 7,
    imagem_url: "/img/blog/capa-41.jpg",
    resumo: "O sistema criado por David Allen em cinco etapas, adaptado à rotina de quem recebe dezenas de mensagens por dia e não consegue acompanhar tudo.",
    conteudo_parte1: "O consultor David Allen criou o GTD, sigla de Getting Things Done, para tirar essa carga da cabeça. A ideia central: anotar tudo num lugar confiável e decidir, para cada item, qual é o próximo passo concreto.",
    conteudo_parte2: "Uma das maiores contribuições do GTD é separar projetos de próximas ações. Um projeto é qualquer resultado que exige mais de um passo, como \"organizar a festa de aniversário\". Uma próxima ação é o primeiro passo físico e concreto, como \"ligar para o buffet e pedir orçamento\". Listas cheias de tarefas vagas, como \"festa\" ou \"carro\", causam procrastinação, porque não deixam claro por onde começar.",
    conteudo_parte3: "O e-mail é um dos maiores consumidores de tempo e o lugar perfeito para aplicar o método. Em vez de deixar mensagens acumuladas e reler as mesmas várias vezes, trate cada uma de uma vez.",
    conteudo_html: "<h2>Sua cabeça não é uma lista de tarefas</h2>\n<p>Pagar o IPTU, ligar para o dentista, responder àquele cliente, comprar o presente. Se tudo isso mora só na memória, uma parte da sua atenção está sempre ocupada tentando não esquecer.</p>\n<p>O consultor David Allen criou o GTD, sigla de Getting Things Done, para tirar essa carga da cabeça. A ideia central: anotar tudo num lugar confiável e decidir, para cada item, qual é o próximo passo concreto.</p>\n<h2>As cinco etapas do GTD</h2>\n<ol>\n<li><strong>Capturar:</strong> anote tudo o que chama a sua atenção, como compromissos, ideias, pendências e e-mails que exigem resposta. Use uma caixa de entrada única, seja um bloco de notas ou um aplicativo.</li>\n<li><strong>Esclarecer:</strong> para cada item, pergunte-se o que ele é e se exige ação. Se não exige, descarte, arquive como referência ou guarde para um dia talvez. Se exige, defina qual é o próximo passo físico.</li>\n<li><strong>Organizar:</strong> coloque cada item no lugar certo: lista de próximas ações, calendário, lista \"aguardando\" ou projetos.</li>\n<li><strong>Refletir:</strong> faça uma revisão semanal para atualizar as listas e planejar os próximos dias.</li>\n<li><strong>Engajar:</strong> escolha o que fazer a cada momento, considerando contexto, tempo disponível, energia e prioridade.</li>\n</ol>\n<p>A regra dos dois minutos é uma das mais populares: se a ação leva menos de dois minutos, faça-a imediatamente, em vez de anotá-la e adiá-la.</p>\n<h2>Próxima ação e projeto: a diferença que muda tudo</h2>\n<p>Uma das maiores contribuições do GTD é separar projetos de próximas ações. Um projeto é qualquer resultado que exige mais de um passo, como \"organizar a festa de aniversário\". Uma próxima ação é o primeiro passo físico e concreto, como \"ligar para o buffet e pedir orçamento\". Listas cheias de tarefas vagas, como \"festa\" ou \"carro\", causam procrastinação, porque não deixam claro por onde começar.</p>\n<ul>\n<li>Ruim: \"Declaração de imposto\".</li>\n<li>Bom: \"Baixar o informe de rendimentos no site do banco\".</li>\n<li>Ruim: \"Saúde\".</li>\n<li>Bom: \"Marcar consulta de rotina com clínico geral\".</li>\n</ul>\n<p>Ao escrever o primeiro passo com um verbo no início, a mente percebe a tarefa como algo possível de executar agora.</p>\n<h2>Esvaziando a caixa de entrada de e-mails</h2>\n<p>O e-mail é um dos maiores consumidores de tempo e o lugar perfeito para aplicar o método. Em vez de deixar mensagens acumuladas e reler as mesmas várias vezes, trate cada uma de uma vez.</p>\n<ul>\n<li><strong>Apague</strong> o que for irrelevante ou promocional. Cancele a inscrição de newsletters que você nunca lê.</li>\n<li><strong>Responda na hora</strong> se levar menos de dois minutos.</li>\n<li><strong>Agende</strong> as respostas mais longas, transformando-as em tarefas com data.</li>\n<li><strong>Delegue</strong> o que for de outra pessoa e anote na lista \"aguardando\" para cobrar depois.</li>\n<li><strong>Arquive</strong> o que serve de referência, usando pastas simples ou a busca.</li>\n</ul>\n<p>Reserve dois ou três horários fixos por dia para ler e-mails, em vez de acompanhar a caixa o tempo todo. Desativar as notificações no celular reduz bastante as interrupções. O objetivo é chegar ao fim do dia com a caixa de entrada vazia, o que significa que tudo foi processado, e não necessariamente respondido.</p>\n<h2>A revisão semanal</h2>\n<p>Sem revisão, o sistema perde a confiança, e a pessoa volta a guardar tudo na cabeça. Reserve de 30 a 60 minutos por semana, em um horário tranquilo. Passe pela caixa de entrada, pelo calendário dos últimos e próximos dias, pela lista de projetos e pela lista \"aguardando\". Pergunte-se se cada projeto tem uma próxima ação definida e se há algo que pode ser removido. Terminar a revisão com a lista atualizada dá uma sensação de controle que dura a semana toda.</p>\n<h2>Ferramentas e adaptação</h2>\n<p>Não existe aplicativo obrigatório. Algumas pessoas preferem listas de papel, outras usam aplicativos como Todoist, Microsoft To Do, Notion, Trello ou as notas do próprio celular. O melhor sistema é o mais simples que você consegue manter. Comece pequeno: crie uma lista de captura, uma de próximas ações e uma de projetos. Com o tempo, acrescente contextos, como \"em casa\", \"no computador\" ou \"na rua\", para filtrar o que é viável em cada situação.</p>\n<p>O GTD pede disciplina inicial, mas o efeito aparece rápido. Em poucas semanas, as pessoas relatam menos esquecimentos, mais clareza sobre prioridades e a sensação de que o trabalho deixou de ser uma nuvem pesada para virar uma sequência de passos pequenos.</p>\n<h2>Exemplo de uma sessão de captura</h2>\n<p>Reserve 20 minutos e escreva, sem filtrar, tudo o que está na sua cabeça: pagar o IPTU, marcar o dentista, resolver o conserto da torneira, responder à proposta do cliente, estudar inglês, comprar presente de aniversário. Depois, passe item por item. O IPTU vira a ação \"abrir o site da prefeitura e emitir a guia\". O dentista vira \"ligar para o consultório na segunda\". O conserto da torneira, se você não for fazer sozinho, entra na lista \"aguardando\" depois de pedir orçamento.</p>\n<p>Depois disso, você terá uma lista concreta de ações, com datas quando necessário, e a sensação de leveza de ter tirado a bagunça da mente. Esse exercício vale ser repetido sempre que a rotina parecer pesada demais.</p>\n<h2>Na prática</h2>\n<p>Não precisa de aplicativo novo para começar: um caderno e uma revisão semanal bastam. Se o sistema ficar pesado, simplifique. O objetivo é ter a cabeça livre, e não manter uma ferramenta bonita.</p>\n"
  },
  {
    id: 42,
    slug: "entrevista-de-emprego-como-se-preparar",
    titulo: "Entrevista de emprego: como se preparar, o que responder e o que perguntar",
    categoria: "Trabalho",
    autor: "Redação Line Rede",
    tempo_leitura: 7,
    imagem_url: "/img/blog/capa-42.jpg",
    resumo: "Pesquisa sobre a empresa, perguntas clássicas, método STAR para contar experiências e cuidados antes, durante e depois da conversa com o recrutador.",
    conteudo_parte1: "Entrevista não é prova de memória. É uma conversa em que a empresa tenta entender se você resolve o problema da vaga, e você tenta entender se quer resolver esse problema. Quem se prepara para as perguntas clássicas, tem histórias concretas na ponta da língua e sabe perguntar de volta chega bem mais tranquilo.",
    conteudo_parte2: "Evite recitar o currículo inteiro. Estruture em três partes: quem você é profissionalmente hoje, o que fez de mais relevante e por que está interessado nessa oportunidade. Duas ou três frases por parte são suficientes, e o ideal é que a resposta dure até dois minutos.",
    conteudo_parte3: "Seja honesto e profissional, sem criticar ex-chefes ou colegas. Foque no que busca à frente, como novos desafios, crescimento ou mudança de área.",
    conteudo_html: "<h2>A pergunta que todo mundo erra</h2>\n<p>\"Fale um pouco sobre você.\" Parece fácil, e muita gente gasta cinco minutos recitando o currículo que o recrutador acabou de ler.</p>\n<p>Entrevista não é prova de memória. É uma conversa em que a empresa tenta entender se você resolve o problema da vaga, e você tenta entender se quer resolver esse problema. Quem se prepara para as perguntas clássicas, tem histórias concretas na ponta da língua e sabe perguntar de volta chega bem mais tranquilo.</p>\n<h2>Pesquisando a empresa</h2>\n<ul>\n<li>Acesse o site oficial para entender o que a empresa faz, seus produtos, clientes e valores.</li>\n<li>Leia notícias recentes, como lançamentos, expansões e prêmios.</li>\n<li>Veja o perfil nas redes profissionais e, se possível, o do recrutador e do gestor da área.</li>\n<li>Consulte avaliações de ex-funcionários em sites especializados, lembrando que são opiniões individuais.</li>\n<li>Entenda os concorrentes e o mercado em que ela atua.</li>\n</ul>\n<p>Com essas informações, você consegue responder com mais precisão à pergunta \"por que você quer trabalhar aqui?\" e também faz perguntas inteligentes ao final da conversa.</p>\n<h2>Perguntas clássicas e como responder</h2>\n<h3>\"Fale sobre você\"</h3>\n<p>Evite recitar o currículo inteiro. Estruture em três partes: quem você é profissionalmente hoje, o que fez de mais relevante e por que está interessado nessa oportunidade. Duas ou três frases por parte são suficientes, e o ideal é que a resposta dure até dois minutos.</p>\n<h3>\"Quais são seus pontos fortes e fracos?\"</h3>\n<p>Escolha dois ou três pontos fortes ligados à vaga e dê exemplos. Para pontos fracos, cite algo real e que não seja essencial ao cargo, explicando o que você já faz para melhorar. Evite respostas prontas como \"sou perfeccionista demais\".</p>\n<h3>\"Por que saiu do emprego anterior?\"</h3>\n<p>Seja honesto e profissional, sem criticar ex-chefes ou colegas. Foque no que busca à frente, como novos desafios, crescimento ou mudança de área.</p>\n<h3>\"Onde você se vê em cinco anos?\"</h3>\n<p>O recrutador quer entender se seus planos são compatíveis com a empresa. Fale de desenvolvimento profissional e de aprendizado, sem prometer permanência eterna nem demonstrar que a vaga é só um degrau.</p>\n<h2>O método STAR para contar histórias</h2>\n<p>Em entrevistas comportamentais, o entrevistador pede exemplos reais, como \"conte uma situação em que você lidou com um conflito\". A estrutura STAR ajuda a responder de forma clara.</p>\n<ul>\n<li><strong>Situação:</strong> qual era o contexto.</li>\n<li><strong>Tarefa:</strong> qual era a sua responsabilidade.</li>\n<li><strong>Ação:</strong> o que você fez, em detalhes.</li>\n<li><strong>Resultado:</strong> o que aconteceu, de preferência com números ou evidências.</li>\n</ul>\n<p>Prepare de quatro a seis histórias que mostrem liderança, trabalho em equipe, resolução de problemas, erro e aprendizado, e lide com prazos apertados. Elas poderão ser adaptadas a várias perguntas.</p>\n<h2>Durante a entrevista</h2>\n<ul>\n<li>Chegue de 10 a 15 minutos antes, ou entre na chamada de vídeo alguns minutos antes, testando câmera, microfone e conexão.</li>\n<li>Vista-se de acordo com a cultura da empresa. Na dúvida, opte por um visual um pouco mais formal.</li>\n<li>Ouça a pergunta inteira antes de responder e peça para repetir se não entendeu.</li>\n<li>Mantenha contato visual, fale com calma e evite gírias.</li>\n<li>Seja sincero. Se não souber algo, diga que não conhece, mas explique como aprenderia.</li>\n</ul>\n<p>Em entrevistas remotas, escolha um local silencioso, com boa iluminação e fundo organizado. Feche aplicativos que emitem notificações e deixe o celular no silencioso.</p>\n<h2>Perguntas para fazer ao entrevistador</h2>\n<p>No fim, quase sempre há espaço para perguntas, e não ter nenhuma pode passar a impressão de falta de interesse. Bons exemplos incluem: como é um dia típico nessa função, quais resultados são esperados nos primeiros 90 dias, como funciona o time e como é feito o feedback. Evite começar por salário e benefícios, a menos que o recrutador toque no assunto. Se a empresa perguntar a sua pretensão, pesquise a média de mercado e apresente uma faixa.</p>\n<h2>Depois da conversa</h2>\n<p>Envie uma mensagem curta de agradecimento no mesmo dia ou no seguinte, reforçando o interesse e citando algum ponto da conversa. Anote o que foi perguntado e o que poderia ter sido melhor. Se houver prazo de retorno, aguarde; se passar, um contato educado é aceitável. Mesmo quando o resultado é negativo, o aprendizado da entrevista melhora as próximas e aumenta as chances de sucesso na seguinte.</p>\n<h2>Entrevistas em grupo, testes e dinâmicas</h2>\n<p>Algumas empresas, principalmente em processos seletivos de grande volume, usam dinâmicas de grupo e testes práticos. Nas dinâmicas, o avaliador observa como você colabora, ouve os colegas e defende ideias, e não apenas quem fala mais alto. Contribua com pontos relevantes, valorize as ideias dos outros e ajude o grupo a chegar a uma conclusão dentro do tempo.</p>\n<p>Em testes técnicos, leia o enunciado com atenção, esclareça dúvidas antes de começar e comunique o seu raciocínio, mesmo quando não chegar à resposta final. Para vagas que envolvem português, matemática, lógica ou ferramentas específicas, treine com materiais semelhantes antes do dia. E, se a empresa pedir um estudo de caso, entregue dentro do prazo e com apresentação organizada, porque o cuidado com os detalhes também é avaliado.</p>\n<p>Lembre-se de que a entrevista é uma via de mão dupla. Além de ser avaliado, você também avalia se o ambiente, a liderança e as condições combinam com seus objetivos. Fazer essa leitura com calma evita decisões precipitadas e aumenta as chances de uma contratação em que as duas partes saem satisfeitas.</p>\n<h2>Na prática</h2>\n<p>Treine em voz alta. Ler as respostas na cabeça engana, e falar com um amigo, ou até com o espelho, mostra onde você trava. Duas rodadas de treino mudam bastante o resultado.</p>\n"
  },
  {
    id: 43,
    slug: "trabalho-remoto-e-hibrido-comunicacao-ergonomia",
    titulo: "Trabalho remoto e híbrido: comunicação, ergonomia e limites que funcionam",
    categoria: "Trabalho",
    autor: "Redação Line Rede",
    tempo_leitura: 7,
    imagem_url: "/img/blog/capa-43.jpg",
    resumo: "Como combinar horários, evitar o excesso de reuniões, montar uma estação de trabalho confortável e proteger o descanso quando a casa vira escritório.",
    conteudo_parte1: "O trabalho remoto e o híbrido deram certo para muita gente e errado para outras tantas, e a diferença quase sempre está em acordos simples: como a equipe se comunica, qual é o horário de cada um e se a cadeira em que a pessoa passa oito horas por dia foi pensada para isso.",
    conteudo_parte2: "Reuniões em excesso são um dos principais motivos de desgaste. Antes de marcar, pergunte se o assunto não pode ser resolvido por escrito. Quando for necessário, defina pauta, duração e quem precisa realmente participar.",
    conteudo_parte3: "Se o empregador exige trabalho remoto, ele tem responsabilidades quanto ao fornecimento ou ao custeio de equipamentos e infraestrutura, conforme o contrato ou o acordo coletivo. Vale conferir as regras da sua empresa e as da legislação trabalhista.",
    conteudo_html: "<h2>Trabalhar de casa não é trabalhar no sofá</h2>\n<p>A liberdade de não pegar trânsito logo vem acompanhada de outras coisas: dor nas costas, reunião demais, mensagem de trabalho às dez da noite.</p>\n<p>O trabalho remoto e o híbrido deram certo para muita gente e errado para outras tantas, e a diferença quase sempre está em acordos simples: como a equipe se comunica, qual é o horário de cada um e se a cadeira em que a pessoa passa oito horas por dia foi pensada para isso.</p>\n<h2>Comunicação clara em equipes distribuídas</h2>\n<p>Quando as pessoas não estão no mesmo espaço, informações deixam de circular de forma natural. Por isso, equipes remotas eficientes escrevem mais e combinam melhor.</p>\n<ul>\n<li><strong>Defina canais.</strong> Estabeleça o que vai por e-mail, o que vai por chat e o que merece uma reunião. Assuntos urgentes e assuntos longos precisam de lugares distintos.</li>\n<li><strong>Escreva mensagens completas.</strong> Em vez de \"oi, tem um minuto?\", explique o assunto e o prazo. Isso permite que a pessoa responda quando puder.</li>\n<li><strong>Registre decisões.</strong> Após uma reunião, envie um resumo com responsáveis e prazos.</li>\n<li><strong>Combine os horários de resposta.</strong> Nem toda mensagem precisa de retorno imediato, e deixar isso claro reduz a ansiedade.</li>\n<li><strong>Use vídeo com critério.</strong> Para alinhamentos delicados, a câmera ajuda. Para atualizações simples, um texto resolve.</li>\n</ul>\n<p>Reuniões em excesso são um dos principais motivos de desgaste. Antes de marcar, pergunte se o assunto não pode ser resolvido por escrito. Quando for necessário, defina pauta, duração e quem precisa realmente participar.</p>\n<h2>Montando uma estação de trabalho saudável</h2>\n<p>Muitas pessoas improvisam o trabalho no sofá ou na cama, e o resultado aparece em dores nas costas, no pescoço e nos punhos. No Brasil, a Norma Regulamentadora 17 trata da ergonomia no trabalho e orienta como adaptar o ambiente ao trabalhador. Mesmo sem equipamentos caros, alguns ajustes fazem diferença.</p>\n<ul>\n<li>Mantenha a tela na altura dos olhos, a cerca de um braço de distância. Em notebooks, use um suporte e um teclado externo.</li>\n<li>Sente-se com os pés apoiados no chão e os joelhos em ângulo de aproximadamente 90 graus. Um apoio improvisado, como uma caixa, ajuda.</li>\n<li>Apoie as costas no encosto da cadeira, com a lombar sustentada por uma almofada, se necessário.</li>\n<li>Deixe os antebraços alinhados com a mesa e os punhos retos ao digitar.</li>\n<li>Garanta boa iluminação, de preferência natural, evitando reflexos na tela.</li>\n<li>Levante-se a cada 50 ou 60 minutos para caminhar e alongar.</li>\n</ul>\n<p>Se o empregador exige trabalho remoto, ele tem responsabilidades quanto ao fornecimento ou ao custeio de equipamentos e infraestrutura, conforme o contrato ou o acordo coletivo. Vale conferir as regras da sua empresa e as da legislação trabalhista.</p>\n<h2>Limites entre trabalho e vida pessoal</h2>\n<p>Sem o deslocamento, é comum que o expediente comece mais cedo e termine mais tarde. Para proteger o descanso, crie rituais. Defina horários de início e de fim, mesmo quando houver flexibilidade, e comunique isso à equipe. Ao terminar, desligue o computador, feche aplicativos de trabalho e, se possível, faça uma caminhada curta para marcar a transição.</p>\n<p>A legislação brasileira reconhece o direito à desconexão em debates e decisões da Justiça do Trabalho, que vêm tratando de situações em que o empregado é cobrado fora do horário. Em qualquer caso, o diálogo com a liderança sobre expectativas de disponibilidade é a melhor forma de evitar conflitos.</p>\n<h2>Cuidando do isolamento e da visibilidade</h2>\n<p>Trabalhar longe dos colegas pode dar a sensação de solidão e de pouca visibilidade para o gestor. Para lidar com isso, combine conversas informais por vídeo, participe de reuniões de equipe e compartilhe o andamento das entregas com regularidade. No modelo híbrido, use os dias de escritório para atividades que se beneficiam do contato presencial, como planejamentos, treinamentos e relacionamento, e deixe as tarefas de concentração para os dias em casa.</p>\n<ul>\n<li>Faça pausas para o almoço longe do computador.</li>\n<li>Crie momentos de convivência, ainda que virtuais, com os colegas.</li>\n<li>Peça feedback com frequência, em vez de esperar a avaliação anual.</li>\n<li>Procure espaços de coworking ou cafés tranquilos quando a casa estiver barulhenta.</li>\n</ul>\n<h2>Para quem é autônomo ou empreendedor</h2>\n<p>Quem trabalha por conta própria tem ainda mais liberdade e, portanto, mais necessidade de organização. Estabeleça uma agenda semanal com blocos para execução, atendimento e planejamento, e reserve um horário fixo para tarefas administrativas, como emissão de notas e cobranças. Separar as finanças pessoais das do negócio também ajuda a ter clareza sobre o resultado real da atividade. O trabalho remoto funciona melhor quando a estrutura, ainda que simples, está bem definida.</p>\n<h2>Como avaliar se o formato está funcionando</h2>\n<p>De tempos em tempos, vale fazer um balanço com perguntas objetivas: estou entregando o que combinei? Tenho dor física frequente? Consigo descansar nos fins de semana? Sinto falta de contato com a equipe? As respostas indicam o que ajustar, seja o horário, o espaço, a forma de comunicação ou até o próprio modelo de trabalho. Líderes também devem medir resultados em vez de horas à frente do computador, porque o controle excessivo de presença online gera estresse sem melhorar a qualidade das entregas.</p>\n<h2>Na prática</h2>\n<p>Combine os acordos antes de reclamar do formato: horário de resposta, canais e dias de escritório. Boa parte do desgaste do trabalho remoto vem de expectativas que ninguém disse em voz alta.</p>\n"
  },
  {
    id: 44,
    slug: "clt-pj-mei-diferencas-direitos-impostos",
    titulo: "CLT, PJ ou MEI: direitos, impostos e o que muda em cada forma de trabalhar",
    categoria: "Trabalho",
    autor: "Redação Line Rede",
    tempo_leitura: 8,
    imagem_url: "/img/blog/capa-44.jpg",
    resumo: "Comparação entre carteira assinada, contratação como pessoa jurídica e microempreendedor individual, com os pontos que costumam gerar dúvidas.",
    conteudo_parte1: "Na carteira assinada entram 13º, férias com adicional, FGTS e proteção em caso de demissão. Como PJ ou MEI, nada disso vem de graça, mas o valor bruto costuma ser maior e a liberdade também. Antes de aceitar qualquer proposta, faça a conta do ano inteiro, e não só do mês. Este é um guia geral, e as regras mudam: confira sempre os valores atuais com um contador.",
    conteudo_parte2: "Do salário bruto são descontados INSS e, dependendo da faixa de renda, Imposto de Renda. Muitas empresas ainda oferecem benefícios, como vale-refeição, vale-transporte e plano de saúde, que aumentam o valor total da remuneração.",
    conteudo_parte3: "O valor bruto costuma ser maior que o de um salário CLT justamente porque a empresa deixa de pagar encargos. Porém, o PJ arca com impostos da empresa, contador, taxas e a contribuição previdenciária. O regime tributário mais usado por pequenas empresas é o Simples Nacional, em que os impostos são calculados sobre o faturamento, com alíquotas que variam conforme a atividade e a faixa de receita.",
    conteudo_html: "<h2>Os mesmos R$ 5 mil não são os mesmos R$ 5 mil</h2>\n<p>Duas propostas com o mesmo valor mensal podem valer muito diferente no fim do ano.</p>\n<p>Na carteira assinada entram 13º, férias com adicional, FGTS e proteção em caso de demissão. Como PJ ou MEI, nada disso vem de graça, mas o valor bruto costuma ser maior e a liberdade também. Antes de aceitar qualquer proposta, faça a conta do ano inteiro, e não só do mês. Este é um guia geral, e as regras mudam: confira sempre os valores atuais com um contador.</p>\n<h2>CLT: carteira assinada</h2>\n<p>O regime da Consolidação das Leis do Trabalho vale para o empregado, que trabalha com subordinação, habitualidade, pessoalidade e remuneração. A empresa registra o contrato na carteira de trabalho e recolhe os encargos. Entre os principais direitos estão:</p>\n<ul>\n<li>Salário, respeitando o mínimo legal ou o piso da categoria.</li>\n<li>13º salário, pago em até duas parcelas.</li>\n<li>Férias de 30 dias com acréscimo de um terço do salário.</li>\n<li>FGTS, depósito mensal feito pelo empregador em conta vinculada, em percentual do salário definido em lei.</li>\n<li>Contribuição ao INSS, que garante aposentadoria, auxílio por doença e salário-maternidade.</li>\n<li>Seguro-desemprego, em caso de demissão sem justa causa, desde que cumpridos os requisitos.</li>\n<li>Jornada regulada, com pagamento de horas extras e descanso semanal remunerado.</li>\n</ul>\n<p>Do salário bruto são descontados INSS e, dependendo da faixa de renda, Imposto de Renda. Muitas empresas ainda oferecem benefícios, como vale-refeição, vale-transporte e plano de saúde, que aumentam o valor total da remuneração.</p>\n<h2>PJ: prestação de serviços como empresa</h2>\n<p>Na contratação como pessoa jurídica, o profissional abre uma empresa, emite nota fiscal e presta serviços a um ou mais clientes. Não há vínculo empregatício. Em compensação, o profissional não recebe automaticamente 13º, férias remuneradas, FGTS ou seguro-desemprego, e precisa se planejar para esses itens e para a aposentadoria.</p>\n<p>O valor bruto costuma ser maior que o de um salário CLT justamente porque a empresa deixa de pagar encargos. Porém, o PJ arca com impostos da empresa, contador, taxas e a contribuição previdenciária. O regime tributário mais usado por pequenas empresas é o Simples Nacional, em que os impostos são calculados sobre o faturamento, com alíquotas que variam conforme a atividade e a faixa de receita.</p>\n<p>Um alerta importante: a Justiça do Trabalho pode reconhecer o vínculo de emprego quando a pessoa, mesmo emitindo nota, trabalha com subordinação, horários fixos e exclusividade. A prática de \"pejotização\" para esconder uma relação de emprego é discutida nos tribunais e pode gerar passivos para a empresa.</p>\n<h2>MEI: microempreendedor individual</h2>\n<p>O MEI é uma categoria criada para formalizar pequenos negócios e autônomos, com baixo custo e burocracia reduzida. Tem um limite anual de faturamento, definido em lei e atualizado pelo governo, e não pode ter participação em outra empresa como sócio ou titular. Pode ter no máximo um funcionário contratado, que recebe o piso da categoria ou o valor mínimo definido em lei.</p>\n<p>A contribuição mensal é feita pelo DAS, um boleto único que inclui a contribuição ao INSS, calculada como um percentual do salário mínimo, e valores fixos de ICMS e ISS, conforme a atividade. Com o DAS em dia, o MEI tem direito a CNPJ, emissão de nota fiscal, acesso a crédito e benefícios do INSS, como auxílio por doença, salário-maternidade e aposentadoria por idade, observados os prazos de carência. Além do pagamento mensal, é preciso enviar a declaração anual de faturamento.</p>\n<ul>\n<li>Nem todas as profissões podem ser MEI. A lista de atividades permitidas está no Portal do Empreendedor.</li>\n<li>Se o faturamento ultrapassar o limite, o negócio precisa migrar para outra categoria, como a microempresa.</li>\n<li>Misturar contas pessoais com as do negócio dificulta o controle e pode causar problemas com a Receita.</li>\n</ul>\n<p>A aposentadoria por tempo de contribuição exige contribuições complementares, o que merece atenção de quem pretende se aposentar pelo MEI.</p>\n<h2>Como comparar propostas</h2>\n<p>Para comparar uma oferta CLT com uma de PJ, é preciso calcular o valor anual líquido, incluindo o que não aparece no contracheque. Uma forma é seguir estes passos:</p>\n<ol>\n<li>Some o salário CLT dos 12 meses, mais o 13º, o terço de férias, o FGTS depositado e o valor dos benefícios.</li>\n<li>Desconte os impostos e encargos aplicáveis a cada opção.</li>\n<li>No caso do PJ, subtraia contador, impostos, contribuição ao INSS e uma reserva mensal para férias, 13º e períodos sem trabalho.</li>\n<li>Compare os números anuais e avalie fatores não financeiros, como estabilidade, plano de carreira e flexibilidade.</li>\n</ol>\n<p>Pela lógica, uma proposta PJ costuma precisar ser bem maior do que a CLT para compensar a perda dos direitos, e a diferença varia conforme o caso e o regime tributário. Também é bom lembrar que a CLT oferece proteção em situações como doença, gravidez e demissão, e o PJ precisa criar essas proteções por conta própria, com reservas e seguros.</p>\n<h2>Qual é o melhor caminho</h2>\n<p>Não existe resposta única. A CLT oferece estabilidade e proteção, o que pesa para quem tem família, financiamento ou prefere previsibilidade. O PJ e o MEI dão mais flexibilidade e potencial de ganho para quem tem clientes próprios, disciplina financeira e aceita o risco. Em qualquer opção, não abra mão de manter reserva de emergência, contribuir para a Previdência e guardar documentos com cuidado. Com informação em mãos, fica mais fácil negociar e escolher o formato que combina com o seu momento de vida.</p>\n<h2>Perguntas que costumam aparecer na hora da decisão</h2>\n<p>Quem está avaliando migrar da CLT para o PJ costuma perguntar se a empresa pode exigir o contrato PJ no lugar da carteira. Pode oferecer, mas o profissional é livre para recusar e a contratação precisa respeitar a realidade da relação. Outra dúvida frequente é sobre plano de saúde: no PJ e no MEI, ele passa a ser contratado por conta própria, em geral por meio de planos empresariais ou de associações, e o custo entra na conta da comparação.</p>\n<p>Há também quem pergunte se vale a pena ter MEI e trabalhar com carteira ao mesmo tempo. É possível ter um emprego CLT e abrir o MEI para atividades paralelas, desde que não haja conflito de interesse com o empregador e que as regras do contrato de trabalho permitam. Nesse caso, as contribuições previdenciárias podem se somar, e o faturamento do MEI continua limitado ao teto anual. Em todos os cenários, registrar receitas e despesas desde o começo evita problemas com o fisco e facilita o acesso a crédito.</p>\n<h2>Na prática</h2>\n<p>Nenhum formato é melhor em tudo. A CLT dá proteção, e o PJ e o MEI dão flexibilidade em troca de disciplina. Faça a conta anual, converse com um contador e só então responda à proposta.</p>\n"
  }
];

async function colunaExiste(tableName, columnName) {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS total
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND COLUMN_NAME = ?`,
    [tableName, columnName]
  );
  return rows[0].total > 0;
}

async function tabelaExiste(tableName) {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS total
     FROM INFORMATION_SCHEMA.TABLES
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?`,
    [tableName]
  );
  return rows[0].total > 0;
}

async function addColIfMissing(table, col, def) {
  if (!(await colunaExiste(table, col))) {
    await db.query(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
  }
}

async function inicializarBanco() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nome VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      senha_hash VARCHAR(255) NOT NULL,
      telefone VARCHAR(30) NULL,
      fonte_trafego VARCHAR(500) NULL,
      tipo_pix VARCHAR(30) NULL,
      chave_pix VARCHAR(160) NULL,
      saldo DECIMAL(10,4) NOT NULL DEFAULT 0.0000,
      criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await addColIfMissing('usuarios', 'telefone', 'VARCHAR(30) NULL');
  await addColIfMissing('usuarios', 'fonte_trafego', 'VARCHAR(500) NULL');
  await addColIfMissing('usuarios', 'tipo_pix', 'VARCHAR(30) NULL');
  await addColIfMissing('usuarios', 'chave_pix', 'VARCHAR(160) NULL');
  await addColIfMissing('usuarios', 'saldo', 'DECIMAL(10,4) NOT NULL DEFAULT 0.0000');
  await addColIfMissing('usuarios', 'status', "VARCHAR(20) NOT NULL DEFAULT 'ativo'");
  await addColIfMissing('usuarios', 'is_admin', 'TINYINT(1) NOT NULL DEFAULT 0');
  await addColIfMissing('usuarios', 'saque_liberado', 'TINYINT(1) NOT NULL DEFAULT 0');
  await addColIfMissing('usuarios', 'motivo_bloqueio', 'VARCHAR(500) NULL');
  await addColIfMissing('usuarios', 'bloqueado_em', 'DATETIME NULL');
  await addColIfMissing('usuarios', 'avatar', 'MEDIUMTEXT NULL');
  await addColIfMissing('usuarios', 'reset_token_hash', 'VARCHAR(64) NULL');
  await addColIfMissing('usuarios', 'reset_expira', 'DATETIME NULL');
  await db.query(`CREATE TABLE IF NOT EXISTS avisos_usuario (
    id INT AUTO_INCREMENT PRIMARY KEY, usuario_id INT NOT NULL, titulo VARCHAR(120) NOT NULL,
    mensagem VARCHAR(1000) NOT NULL, tipo VARCHAR(20) NOT NULL DEFAULT 'aviso', lido TINYINT(1) NOT NULL DEFAULT 0,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX (usuario_id))`);
  await db.query(`CREATE TABLE IF NOT EXISTS saldo_historico (
    id INT AUTO_INCREMENT PRIMARY KEY, usuario_id INT NOT NULL, tipo VARCHAR(20) NOT NULL, valor DECIMAL(10,4) NOT NULL,
    saldo_anterior DECIMAL(10,4) NOT NULL, saldo_novo DECIMAL(10,4) NOT NULL, motivo VARCHAR(255) NULL,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX (usuario_id))`);

  // Conta do administrador master (ADMIN_EMAIL / ADMIN_PASSWORD): cria ou promove sem alterar senha existente
  try {
    const admEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const admSenha = String(process.env.ADMIN_PASSWORD || '');
    if (admEmail) {
      const [ex] = await db.query('SELECT id FROM usuarios WHERE email = ?', [admEmail]);
      if (ex.length) {
        await db.query("UPDATE usuarios SET is_admin = 1, status = 'ativo' WHERE id = ?", [ex[0].id]);
      } else if (admSenha && !/troque/i.test(admSenha)) {
        const hash = await require('bcryptjs').hash(admSenha, 10);
        await db.query("INSERT INTO usuarios (nome, email, senha_hash, is_admin, status) VALUES (?, ?, ?, 1, 'ativo')", ['Administrador', admEmail, hash]);
      }
    }
  } catch (e) { console.error('Admin seed:', e.message); }

  try {
    await db.query('ALTER TABLE usuarios MODIFY COLUMN saldo DECIMAL(10,4) NOT NULL DEFAULT 0.0000');
  } catch (_) {}

  await db.query(`
    CREATE TABLE IF NOT EXISTS artigos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      slug VARCHAR(160) NULL,
      titulo VARCHAR(200) NOT NULL,
      categoria VARCHAR(50) NOT NULL DEFAULT 'Geral',
      autor VARCHAR(80) NULL,
      tempo_leitura INT NOT NULL DEFAULT 4,
      imagem_url VARCHAR(255) NULL,
      resumo VARCHAR(500) NULL,
      conteudo_parte1 TEXT NOT NULL,
      conteudo_parte2 TEXT NOT NULL,
      conteudo_parte3 TEXT NULL,
      publicado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await addColIfMissing('artigos', 'slug', 'VARCHAR(160) NULL');
  await addColIfMissing('artigos', 'autor', 'VARCHAR(80) NULL');
  await addColIfMissing('artigos', 'tempo_leitura', 'INT NOT NULL DEFAULT 4');
  await addColIfMissing('artigos', 'imagem_url', 'VARCHAR(255) NULL');
  await addColIfMissing('artigos', 'resumo', 'VARCHAR(500) NULL');
  await addColIfMissing('artigos', 'conteudo_parte3', 'TEXT NULL');
  await addColIfMissing('artigos', 'publicado_em', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP');
  await addColIfMissing('artigos', 'conteudo_html', 'MEDIUMTEXT NULL');

  for (const art of ARTIGOS_BASE) {
    const [existe] = await db.query('SELECT id FROM artigos WHERE id = ?', [art.id]);
    if (existe.length > 0) {
      await db.query(
        `UPDATE artigos
         SET slug = ?, titulo = ?, categoria = ?, autor = ?, tempo_leitura = ?,
             imagem_url = ?, resumo = ?, conteudo_parte1 = ?, conteudo_parte2 = ?, conteudo_parte3 = ?, conteudo_html = ?
         WHERE id = ?`,
        [
          art.slug,
          art.titulo,
          art.categoria,
          art.autor,
          art.tempo_leitura,
          art.imagem_url,
          art.resumo,
          art.conteudo_parte1,
          art.conteudo_parte2,
          art.conteudo_parte3,
          art.conteudo_html || null,
          art.id
        ]
      );
    } else {
      await db.query(
        `INSERT INTO artigos (id, slug, titulo, categoria, autor, tempo_leitura, imagem_url, resumo, conteudo_parte1, conteudo_parte2, conteudo_parte3, conteudo_html)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          art.id,
          art.slug,
          art.titulo,
          art.categoria,
          art.autor,
          art.tempo_leitura,
          art.imagem_url,
          art.resumo,
          art.conteudo_parte1,
          art.conteudo_parte2,
          art.conteudo_parte3,
          art.conteudo_html || null
        ]
      );
    }
  }

  await db.query(`
    CREATE TABLE IF NOT EXISTS links (
      id INT AUTO_INCREMENT PRIMARY KEY,
      usuario_id INT NOT NULL,
      slug VARCHAR(50) NOT NULL UNIQUE,
      url_destino TEXT NOT NULL,
      etapas INT NOT NULL DEFAULT 1,
      titulo VARCHAR(150) NULL,
      cliques INT NOT NULL DEFAULT 0,
      artigo_id INT NULL,
      ativo TINYINT(1) NOT NULL DEFAULT 1,
      criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  try {
    await db.query('ALTER TABLE links MODIFY COLUMN slug VARCHAR(50) NOT NULL');
  } catch (_) {}
  await addColIfMissing('links', 'ativo', 'TINYINT(1) NOT NULL DEFAULT 1');

  await db.query(`
    CREATE TABLE IF NOT EXISTS cliques_log (
      id INT AUTO_INCREMENT PRIMARY KEY,
      link_id INT NOT NULL,
      ip VARCHAR(45) NULL,
      user_agent VARCHAR(255) NULL,
      referer VARCHAR(500) NULL,
      etapa_atual INT NOT NULL DEFAULT 1,
      concluido TINYINT(1) NOT NULL DEFAULT 0,
      valido TINYINT(1) NOT NULL DEFAULT 1,
      ganho_gerado DECIMAL(10,4) NOT NULL DEFAULT 0.0000,
      criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await addColIfMissing('cliques_log', 'user_agent', 'VARCHAR(255) NULL');
  await addColIfMissing('cliques_log', 'referer', 'VARCHAR(500) NULL');
  await addColIfMissing('cliques_log', 'concluido', 'TINYINT(1) NOT NULL DEFAULT 0');
  await addColIfMissing('cliques_log', 'valido', 'TINYINT(1) NOT NULL DEFAULT 1');
  await addColIfMissing('cliques_log', 'ganho_gerado', 'DECIMAL(10,4) NOT NULL DEFAULT 0.0000');
  await addColIfMissing('cliques_log', 'criado_em', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP');
  await addColIfMissing('cliques_log', 'etapa_servida_em', 'DATETIME NULL');
  await addColIfMissing('cliques_log', 'imp_ok', 'TINYINT(1) NOT NULL DEFAULT 0');
  await addColIfMissing('cliques_log', 'motivo_invalido', 'VARCHAR(60) NULL');
  await addColIfMissing('cliques_log', 'fingerprint', 'VARCHAR(40) NULL');
  await addColIfMissing('links', 'bloqueado', 'TINYINT(1) NOT NULL DEFAULT 0');

  await db.query(`
    CREATE TABLE IF NOT EXISTS mensagens_contato (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nome VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL,
      assunto VARCHAR(80) NULL,
      mensagem TEXT NOT NULL,
      ip VARCHAR(45) NULL,
      criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS denuncias (
      id INT AUTO_INCREMENT PRIMARY KEY,
      link_id INT NOT NULL,
      motivo VARCHAR(40) NOT NULL,
      ip VARCHAR(45) NULL,
      criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_denuncias_link (link_id)
    )
  `);

  if (!(await tabelaExiste('saques'))) {
    await db.query(`
      CREATE TABLE saques (
        id INT AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT NOT NULL,
        valor DECIMAL(10,2) NOT NULL,
        tipo_pix VARCHAR(30) NOT NULL,
        chave_pix VARCHAR(160) NOT NULL,
        titular VARCHAR(120) NOT NULL,
        status ENUM('pendente', 'aprovado', 'pago', 'recusado') NOT NULL DEFAULT 'pendente',
        observacao VARCHAR(255) NULL,
        criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_saques_usuario (usuario_id)
      )
    `);
  }
}

module.exports = inicializarBanco;
module.exports.ARTIGOS_BASE = ARTIGOS_BASE;
