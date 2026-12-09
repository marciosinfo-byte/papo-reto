// Conteúdo do estudo, do desafio e dos dilemas (dos PDFs "Bora conversar antes de namorar?" e "Desafio 28 dias")
window.PR = {};

PR.estudo = [
  { id:'motivacao', title:'Por que eu quero namorar agora?',
    verses:[['O coração é mais enganoso que qualquer outra coisa... Eu, o Senhor, sondo o coração e examino a mente.','Jeremias 17:9-10']],
    text:'Às vezes a gente acha que está pronto para namorar, mas no fundo só está querendo preencher um vazio, fugir do tédio, provar algo para os amigos ou curtir a emoção da novidade. Deus quer que você entre num relacionamento inteiro(a), e não procurando alguém para tapar buracos.',
    ask:'Na real: o que mais está te motivando a querer namorar hoje?',
    options:[
      ['carencia','Vazio ou solidão (sensação de precisar de alguém para me completar)'],
      ['pressao','Pressão de amigos / todo mundo ao redor está namorando'],
      ['emocao','Empolgação, curtir a novidade ou um crush específico'],
      ['proposito','Desejo maduro de construir um futuro com propósito em Deus']]},
  { id:'tempo', title:'Não acorde o amor antes da hora',
    verses:[['Não despertem nem provoquem o amor enquanto ele não o quiser.','Cânticos 8:4'],['Tudo tem o seu tempo determinado...','Eclesiastes 3:1']],
    text:'Sabe quando você tira uma fruta do pé antes da hora? Ela até parece bonita por fora, mas é azeda e estraga rápido. Na Bíblia, namoro não é passatempo — é o caminho que prepara duas pessoas para construir uma família lá na frente. Começar antes de ter maturidade emocional e espiritual costuma gerar ansiedade em vez de paz.',
    ask:'Você sente paz de Deus nessa decisão ou está sentindo ansiedade e pressa? Por quê?',
    options:[
      ['ansioso','Muita ansiedade e pressa para dar certo logo'],
      ['inseguro','Às vezes sinto paz, mas fico inseguro(a) de ficar pra trás'],
      ['paz','Paz e tranquilidade para esperar o tempo certo']]},
  { id:'riscos', title:'Alerta de spoiler: os riscos de pular etapas',
    verses:[],
    text:'Falar de riscos não é para colocar medo em você, mas para você não cair em armadilhas que machucam muita gente boa:',
    risks:[
      ['Esfriar com Deus','Trocar o tempo de oração, leitura da Bíblia e comunhão na igreja por mensagens o dia inteiro e dependência emocional.'],
      ['Passar dos limites físicos e emocionais','Quando a intimidade vai longe demais cedo demais, surgem culpa, pressão e feridas difíceis de curar.'],
      ['Se afastar de quem ama você','Começar a esconder coisas dos pais, mentir sobre onde vai ou se isolar dos amigos e líderes.'],
      ['Atrapalhar seu crescimento agora','Deixar estudos, sonhos, dons e amadurecimento pessoal de lado para viver em função de uma pessoa.'],
      ['Feridas no coração','Quando não há maturidade para lidar com ciúmes, inseguranças e diferenças, o que era para ser bênção vira desgaste.']],
    ask:'Qual desses riscos você percebe que precisa ter mais cuidado na sua vida hoje?',
    options:[['fe','Esfriar com Deus'],['limites','Passar dos limites físicos e emocionais'],['isolamento','Se afastar de quem ama você'],['foco','Atrapalhar meu crescimento agora'],['feridas','Feridas no coração']]},
  { id:'terreno', title:'Preparar o terreno & caminhar na mesma direção',
    verses:[['Prepare o seu trabalho fora e deixe tudo pronto no campo; depois construa a sua casa.','Provérbios 24:27'],['Acima de tudo, guarde o seu coração, pois dele depende toda a sua vida.','Provérbios 4:23']],
    text:'Antes de construir a casa (um relacionamento), Deus pede para preparar o terreno: cuidar da sua fé, do seu caráter, dos seus estudos e da sua relação com seus pais (Efésios 6:1). Além disso, namorar alguém que ama a Jesus de verdade faz toda a diferença para vocês puxarem um ao outro para cima, e não para longe de Deus (2 Coríntios 6:14).',
    ask:'Hoje, você sente que está cuidando bem do "seu terreno" com Deus e com seus pais? O que precisa melhorar?',
    options:[
      ['precisa_cuidar','Preciso organizar muito minha vida com Deus e com meus pais'],
      ['em_progresso','Estou no caminho, mas sei que preciso amadurecer mais'],
      ['solido','Tenho mantido rotina de fé sólida e bom diálogo em casa']]}
];

PR.raiox = [
  'Minha vida com Deus está firme hoje, independente de namorar ou não?',
  'Consigo conversar abertamente com meus pais e líderes sobre esse assunto?',
  'Tenho clareza sobre limites físicos e emocionais para honrar a Deus?',
  'Se Deus mostrar que ainda não é a hora, estou disposto(a) a esperar em paz?'
];
PR.raioxOpts = [['sim','Sim'],['nao','Não'],['pensar','Preciso pensar']];
PR.oracaoEstudo = 'Senhor, obrigado porque o Senhor me ama e se importa com cada detalhe da minha vida. Eu não quero esconder nada de Ti. Fala ao meu coração, tira toda ansiedade, me mostra se este é o tempo certo ou se preciso amadurecer mais antes de dar esse passo. Guarda meu coração e guia minhas decisões. Em nome de Jesus, amém.';
PR.oracaoFinal = 'Senhor, obrigado porque Tu te importas com a minha vida emocional. Tira toda ansiedade do meu coração, guarda meus passos e me ensina a esperar o tempo certo com sabedoria. Amém!';

// Cada semana tem 7 dias: 5 leituras, 1 dia de missão e 1 dia de reflexão (28 no total).
PR.weeks = [
  { id:1, title:'Identidade e Sabedoria', sub:'Antes de escolher, aprenda a decidir',
    idea:'Deus chama você para buscar sabedoria acima de tudo e guardar o coração (Provérbios 4:23). Quem sabe quem é em Deus não entra em um namoro por carência ou pressão.',
    mission:'Ore antes de abrir a Bíblia todos os dias pedindo: "Senhor, mostra o que eu ainda não enxergo sobre mim mesmo(a)."',
    q:'O que Deus falou comigo nesta semana? (Seja 100% sincero)',
    days:[['Provérbios 1','O temor do Senhor é o princípio do conhecimento...'],['Provérbios 2','Se aceitar as minhas palavras e guardar os meus mandamentos...'],['Provérbios 3','Confie no Senhor de todo o seu coração e não se apoie no seu próprio entendimento.'],['Provérbios 4','Acima de tudo, guarde o seu coração, pois dele depende toda a sua vida.'],['Salmos 139:1-18','Tu me cercas, por trás e pela frente, e pões a tua mão sobre mim.']]},
  { id:2, title:'O Verdadeiro Amor', sub:'Muito além do frio na barriga',
    idea:'Paixão é emoção; amor bíblico é decisão diária de paciência, respeito, bondade e colocar o bem do outro acima do próprio egoísmo.',
    mission:'Leia 1 Coríntios 13:4-7 trocando a palavra "amor" pelo seu próprio nome. Anote onde você ainda precisa amadurecer.',
    q:'Em qual atitude de 1 Coríntios 13 eu mais preciso crescer hoje?',
    days:[['1 Coríntios 13:1-7','O amor é paciente, o amor é bondoso. Não inveja, não se vangloria...'],['1 Coríntios 13:8-13','O amor nunca perece... Assim, permanecem agora estes três: a fé, a esperança e o amor.'],['Filipenses 2:1-11','Nada façam por ambição egoísta... considerem os outros superiores a si mesmos.'],['Romanos 12:9-21','O amor deve ser sincero. Odeiem o que é mau; apeguem-se ao que é bom.'],['1 João 4:7-21','Amados, amemos uns aos outros, pois o amor procede de Deus.']]},
  { id:3, title:'Santidade, Corpo e Limites', sub:'Protegendo o que tem valor',
    idea:'Pureza não é uma lista de regras chatas; é honrar a Deus com o próprio corpo e respeitar a outra pessoa como templo do Espírito Santo.',
    mission:'Identifique quais horários, lugares, conversas ou hábitos nas redes sociais costumam enfraquecer seus limites.',
    q:'Quais limites claros eu preciso estabelecer desde já para honrar a Deus?',
    days:[['1 Tessalonicenses 4:1-8','A vontade de Deus é que vocês sejam santificados: abstenham-se da imoralidade.'],['1 Coríntios 6:18-20','Acaso não sabem que o corpo de vocês é santuário do Espírito Santo?'],['2 Timóteo 2:22','Fuja dos desejos malignos da juventude e siga a justiça, a fé, o amor e a paz.'],['Salmos 119:9-16','Como pode o jovem manter pura a sua conduta? Vivendo de acordo com a tua palavra.'],['1 Pedro 1:13-16','Como filhos obedientes, não se deixem amoldar pelos maus desejos de outrora.']]},
  { id:4, title:'Cristo no Centro e Andando na Luz', sub:'Transparência, diálogo e maturidade',
    idea:'Relacionamentos saudáveis não vivem escondidos. Eles têm conversa limpa, sabedoria para resolver conflitos e prestação de contas com pais e líderes.',
    mission:'Converse abertamente com seus pais ou líder sobre o que Deus falou com você nestas 4 semanas.',
    q:'Depois dessas 4 semanas, o que mudou na minha forma de pensar sobre namoro?',
    days:[['Efésios 4:25-32','Cada um de vocês deve abandonar a mentira e falar a verdade ao seu próximo...'],['Efésios 5:1-21','Vivam em amor, como também Cristo nos amou e se entregou por nós...'],['Colossenses 3:12-17','Como eleitos de Deus, revistam-se de compaixão, bondade, humildade...'],['Provérbios 15:1-4','A resposta calma desvia a fúria, mas a palavra ríspida desperta a ira.'],['Tiago 1:19-25','Sejam todos prontos para ouvir, tardios para falar e tardios para irar-se.']]}
];

PR.scenarios = [
  { id:1, title:'Ciúmes & redes sociais',
    situation:'Você percebe que a pessoa de quem você gosta curtiu fotos antigas e interagiu nos stories com alguém que te deixa inseguro(a). O que você faz?',
    choices:[
      ['Mando mensagem na hora cobrando satisfação e posto um story de indireta.','Cuidado! Reagir no impulso e expor sentimentos nas redes gera ruído e imaturidade. A Bíblia ensina controle próprio e conversa direta e calma (Pv 15:1).','warning'],
      ['Respiro fundo, guardo pra mim primeiro e chamo a pessoa para uma conversa calma e sincera.','Excelente! Transparência com maturidade constrói confiança e evita joguinhos emocionais desnecessários.','success']]},
  { id:2, title:'Pressão de limites no namoro',
    situation:'Vocês estão sozinhos em um ambiente tranquilo e o clima esquenta. Um dos dois quer avançar além do que tinham combinado.',
    choices:[
      ['Deixo rolar pra não parecer chato(a) ou perder a pessoa.','Atenção: ceder por medo de perder o outro enfraquece sua identidade. Limites claros protegem seu coração e honram a Deus (1 Ts 4:3-5).','danger'],
      ['Lembro com carinho do combinado, mudo de ambiente e reafirmo os limites que protegem nós dois.','Parabéns! Quem ama de verdade respeita o ritmo do outro e não coloca o prazer do momento acima dos princípios de Deus.','success']]},
  { id:3, title:'Conselho dos pais e líderes',
    situation:'Seus pais ou mentor sugerem que você espere um pouco mais antes de engatar um namoro oficial, mas você queria muito agora.',
    choices:[
      ['Fico com raiva, escondo o relacionamento e continuo conversando escondido.','Relacionamentos mantidos na sombra geram culpa, ansiedade e feridas na família. Deixar tudo às claras traz paz (Pv 28:13).','danger'],
      ['Ouço com respeito, busco entender os motivos deles e peço a Deus paciência para amadurecer.','Grande maturidade! Honrar conselhos de quem te ama abre caminhos de bênção e sabedoria (Pv 1:8).','success']]},
  { id:4, title:'"Só ficar, sem compromisso"',
    situation:'Um(a) amigo(a) propõe vocês ficarem de vez em quando, sem compromisso e sem ninguém saber. "Não vai mudar nada entre a gente."',
    choices:[
      ['Topo. Se ninguém souber, não tem problema.','Cuidado: o que precisa ficar escondido já mostra que algo não está certo. Envolver o coração e o corpo sem compromisso costuma deixar feridas dos dois lados (Pv 4:23).','danger'],
      ['Agradeço a sinceridade, digo que não quero esse tipo de relação e mantenho a amizade com limites claros.','Muito bem! Dizer "não" com respeito protege você e a outra pessoa. Fugir do que enfraquece e seguir a paz é o caminho (2 Tm 2:22).','success']]},
  { id:5, title:'Depois do término',
    situation:'Um relacionamento terminou. Você passa o dia olhando o perfil da pessoa e, de madrugada, dá vontade de mandar uma mensagem longa.',
    choices:[
      ['Mando a mensagem e posto uma indireta para ela ver.','Entendível, mas decisões tomadas na dor da madrugada quase sempre pioram a ferida. Quem não domina a si mesmo fica sem proteção (Pv 25:28).','warning'],
      ['Silencio o perfil por um tempo, conto para alguém de confiança e levo a dor para Deus em oração.','Isso é cuidar do coração. Deus está perto de quem tem o coração quebrado (Sl 34:18), e você não precisa passar por isso sozinho(a).','success']]},
  { id:6, title:'Alguém mais velho na internet',
    situation:'Uma pessoa mais velha que você conheceu online é muito carinhosa, diz que você é especial, pede fotos e fala para não contar a ninguém sobre vocês.',
    choices:[
      ['Mando as fotos e guardo segredo, para não perder a pessoa.','Pare aqui: pedir fotos e segredo é sinal de perigo, não de amor. Você não tem culpa por ter conversado — mas não envie nada e conte para um adulto de confiança. O prudente vê o perigo e se protege (Pv 22:3).','danger'],
      ['Não envio nada, paro a conversa e conto para meus pais ou meu líder.','Atitude certíssima e corajosa. Quem cuida de você de verdade nunca pede segredo. Contar para um adulto de confiança é proteção, não exagero (Pv 22:3).','success']]},
  { id:7, title:'Zoação no grupo de amigos',
    situation:'No grupo, a galera zoa você porque nunca namorou nem ficou com ninguém. "Vai ficar pra titia/titio!"',
    choices:[
      ['Arrumo alguém rapidinho só para provar que consigo.','Começar algo só para agradar os outros é construir sobre areia. Você não precisa provar nada para ninguém (Gl 1:10).','warning'],
      ['Levo na boa: sei quem eu sou em Deus e não preciso de um namoro para ter valor.','Isso é identidade firme! Você foi feito(a) de modo especial e admirável (Sl 139:14). Seu tempo vai chegar no tempo certo.','success']]},
  { id:8, title:'O celular e o tempo com Deus',
    situation:'Você começou a conversar com alguém e percebe que faz dias que não ora nem lê a Bíblia, mas fica no celular até de madrugada.',
    choices:[
      ['Depois eu volto. Agora é fase de conhecer a pessoa.','Atenção ao primeiro risco do estudo: esfriar com Deus. O que vem primeiro na agenda acaba vindo primeiro no coração (Mt 6:33).','warning'],
      ['Combinamos um horário para conversar, e eu separo meu tempo com Deus antes.','Equilíbrio de quem tem maturidade! Buscar primeiro o Reino coloca todo o resto no lugar certo (Mt 6:33).','success']]}
];

PR.selos = [
  ['estudo','Coração sondado','Concluiu o estudo Papo Reto','heart-pulse'],
  ['sem1','Sábio(a)','Fechou a Semana 1','lightbulb'],
  ['sem2','Amor de verdade','Fechou a Semana 2','heart-handshake'],
  ['sem3','Limites firmes','Fechou a Semana 3','shield'],
  ['sem4','Na luz','Fechou a Semana 4','sun'],
  ['seq7','7 dias seguidos','Uma semana de sequência','flame'],
  ['dilemas','Decisões maduras','Respondeu os 8 dilemas','gamepad-2'],
  ['checkpoint','Coração preparado','Fez o checkpoint final','badge-check']
];

// Textos narrados (os áudios ficam em audio/<id>.mp3, gerados com a voz "Dora")
PR.falas = () => {
  const f = {};
  PR.estudo.forEach((q, i) => {
    f['estudo-' + (i + 1)] = [q.title + '.', ...q.verses.map(v => `${v[0]} ${v[1]}.`), q.text, ...(q.risks || []).map(r => `${r[0]}: ${r[1]}`), q.ask].join(' ');
  });
  f['raiox'] = 'Raio-X da sinceridade. Responda diante de Deus. ' + PR.raiox.join(' ');
  f['oracao-estudo'] = PR.oracaoEstudo;
  f['oracao-final'] = PR.oracaoFinal;
  PR.weeks.forEach(w => {
    f['semana-' + w.id] = `Semana ${w.id}: ${w.title}. ${w.sub}. ${w.idea} Missão prática: ${w.mission}`;
    w.days.forEach((d, i) => { f[`dia-${w.id}-${i + 1}`] = `Dia ${i + 1}. Leitura de hoje: ${d[0]}. ${d[1]}`; });
    f['missao-' + w.id] = 'Dia 6. Missão prática. ' + w.mission;
    f['reflexao-' + w.id] = 'Dia 7. Reflexão da semana. ' + w.q;
  });
  PR.scenarios.forEach(s => {
    f['dilema-' + s.id] = `${s.title}. ${s.situation} O que você faria?`;
    s.choices.forEach((c, i) => { f[`dilema-${s.id}-${i}`] = c[1]; });
  });
  f['exemplo'] = 'Oi! Eu vou ler o estudo com você. Acima de tudo, guarde o seu coração, pois dele depende toda a sua vida.';
  return f;
};

// Livros da Bíblia: [arquivo, nome, código do Bible.com, abreviações aceitas na busca]
PR.livros = [
  ['Gen','Gênesis','GEN','gn gen'],['Exod','Êxodo','EXO','ex exo'],['Lev','Levítico','LEV','lv lev'],['Num','Números','NUM','nm num'],['Deut','Deuteronômio','DEU','dt deut'],
  ['Josh','Josué','JOS','js jos'],['Judg','Juízes','JDG','jz jui'],['Ruth','Rute','RUT','rt'],['1Sam','1 Samuel','1SA','1sm 1 sm'],['2Sam','2 Samuel','2SA','2sm 2 sm'],
  ['1Kgs','1 Reis','1KI','1rs 1 rs'],['2Kgs','2 Reis','2KI','2rs 2 rs'],['1Chr','1 Crônicas','1CH','1cr 1 cr'],['2Chr','2 Crônicas','2CH','2cr 2 cr'],['Ezra','Esdras','EZR','ed esd'],
  ['Neh','Neemias','NEH','ne nee'],['Esth','Ester','EST','et est'],['Job','Jó','JOB','jo job'],['Ps','Salmos','PSA','sl salmo'],['Prov','Provérbios','PRO','pv prov'],
  ['Eccl','Eclesiastes','ECC','ec ecl'],['Song','Cânticos','SNG','ct cantares cantico'],['Isa','Isaías','ISA','is isa'],['Jer','Jeremias','JER','jr jer'],['Lam','Lamentações','LAM','lm lam'],
  ['Ezek','Ezequiel','EZK','ez eze'],['Dan','Daniel','DAN','dn dan'],['Hos','Oseias','HOS','os ose'],['Joel','Joel','JOL','jl'],['Amos','Amós','AMO','am'],
  ['Obad','Obadias','OBA','ob obd'],['Jonah','Jonas','JON','jn jon'],['Mic','Miqueias','MIC','mq miq'],['Nah','Naum','NAM','na'],['Hab','Habacuque','HAB','hc hab'],
  ['Zeph','Sofonias','ZEP','sf sof'],['Hag','Ageu','HAG','ag'],['Zech','Zacarias','ZEC','zc zac'],['Mal','Malaquias','MAL','ml mal'],
  ['Matt','Mateus','MAT','mt mat'],['Mark','Marcos','MRK','mc mar'],['Luke','Lucas','LUK','lc luc'],['John','João','JHN','joao'],['Acts','Atos','ACT','at'],
  ['Rom','Romanos','ROM','rm rom'],['1Cor','1 Coríntios','1CO','1co 1 co 1cor'],['2Cor','2 Coríntios','2CO','2co 2 co 2cor'],['Gal','Gálatas','GAL','gl gal'],['Eph','Efésios','EPH','ef efe'],
  ['Phil','Filipenses','PHP','fp fl fil'],['Col','Colossenses','COL','cl col'],['1Thess','1 Tessalonicenses','1TH','1ts 1 ts'],['2Thess','2 Tessalonicenses','2TH','2ts 2 ts'],['1Tim','1 Timóteo','1TI','1tm 1 tm'],
  ['2Tim','2 Timóteo','2TI','2tm 2 tm'],['Titus','Tito','TIT','tt'],['Phlm','Filemom','PHM','fm flm'],['Heb','Hebreus','HEB','hb heb'],['Jas','Tiago','JAS','tg'],
  ['1Pet','1 Pedro','1PE','1pe 1 pe'],['2Pet','2 Pedro','2PE','2pe 2 pe'],['1John','1 João','1JN','1jo 1 jo'],['2John','2 João','2JN','2jo 2 jo'],['3John','3 João','3JN','3jo 3 jo'],
  ['Jude','Judas','JUD','jd'],['Rev','Apocalipse','REV','ap apoc']
];
PR.capitulos = {Gen:50,Exod:40,Lev:27,Num:36,Deut:34,Josh:24,Judg:21,Ruth:4,'1Sam':31,'2Sam':24,'1Kgs':22,'2Kgs':25,'1Chr':29,'2Chr':36,Ezra:10,Neh:13,Esth:10,Job:42,Ps:150,Prov:31,Eccl:12,Song:8,Isa:66,Jer:52,Lam:5,Ezek:48,Dan:12,Hos:14,Joel:3,Amos:9,Obad:1,Jonah:4,Mic:7,Nah:3,Hab:3,Zeph:3,Hag:2,Zech:14,Mal:4,Matt:28,Mark:16,Luke:24,John:21,Acts:28,Rom:16,'1Cor':16,'2Cor':13,Gal:6,Eph:6,Phil:4,Col:4,'1Thess':5,'2Thess':3,'1Tim':6,'2Tim':4,Titus:3,Phlm:1,Heb:13,Jas:5,'1Pet':5,'2Pet':3,'1John':5,'2John':1,'3John':1,Jude:1,Rev:22};
// Versões para ler fora do app (texto com direitos autorais: abre no site oficial do Bible.com)
PR.versoesExternas = [
  ['NVT', 1930, 'Nova Versão Transformadora', 'linguagem atual, ótima para começar'],
  ['NTLH', 211, 'Nova Tradução na Linguagem de Hoje', 'a mais simples de entender'],
  ['NVI', 129, 'Nova Versão Internacional', 'equilíbrio entre clareza e fidelidade']
];
PR.bibliaCredito = 'Texto bíblico: Bíblia Livre (BLIVRE), Copyright © 2018 Diego Santos, Mario Sérgio e Marco Teles. Licença Creative Commons Atribuição 4.0 Brasil.';
