// Regras puras de D&D 2024 (5.5e) — sem dependência de DOM.
export const ABILITIES = ['for', 'des', 'con', 'int', 'sab', 'car'];
export const ABILITY_LABELS = { for: 'Força', des: 'Destreza', con: 'Constituição', int: 'Inteligência', sab: 'Sabedoria', car: 'Carisma' };
export const ABILITY_SHORT = { for: 'FOR', des: 'DES', con: 'CON', int: 'INT', sab: 'SAB', car: 'CAR' };
export const ALIGNMENTS = ['Sem alinhamento', 'Leal e Bom', 'Neutro e Bom', 'Caótico e Bom', 'Leal e Neutro', 'Neutro', 'Caótico e Neutro', 'Leal e Mau', 'Neutro e Mau', 'Caótico e Mau'];

export const SKILLS = [
  { id: 'atletismo', nome: 'Atletismo', atr: 'for' },
  { id: 'acrobacia', nome: 'Acrobacia', atr: 'des' },
  { id: 'furtividade', nome: 'Furtividade', atr: 'des' },
  { id: 'prestidigitação', nome: 'Prestidigitação', atr: 'des' },
  { id: 'arcanismo', nome: 'Arcanismo', atr: 'int' },
  { id: 'historia', nome: 'História', atr: 'int' },
  { id: 'investigacao', nome: 'Investigação', atr: 'int' },
  { id: 'natureza', nome: 'Natureza', atr: 'int' },
  { id: 'religiao', nome: 'Religião', atr: 'int' },
  { id: 'animais', nome: 'Adestrar Animais', atr: 'sab' },
  { id: 'intuicao', nome: 'Intuição', atr: 'sab' },
  { id: 'medicina', nome: 'Medicina', atr: 'sab' },
  { id: 'percepcao', nome: 'Percepção', atr: 'sab' },
  { id: 'sobrevivencia', nome: 'Sobrevivência', atr: 'sab' },
  { id: 'atencao', nome: 'Atuação', atr: 'car' },
  { id: 'enganação', nome: 'Enganação', atr: 'car' },
  { id: 'intimidacao', nome: 'Intimidação', atr: 'car' },
  { id: 'persuasao', nome: 'Persuasão', atr: 'car' }
];

export const mod = (v) => Math.floor((Number(v || 10) - 10) / 2);
export const fmt = (n) => (n >= 0 ? '+' + n : '' + n);
export const profBonus = (level) => 2 + Math.floor((Math.max(1, Number(level) || 1) - 1) / 4);
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

// Compra de pontos (D&D 2024): 27 pontos, valores base 8 a 15 antes dos bônus.
export const POINT_BUY_TOTAL = 27;
export const POINT_BUY_MIN = 8;
export const POINT_BUY_MAX = 15;
export const POINT_BUY_COST = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
export const pointBuyCost = (v) => POINT_BUY_COST[clamp(Math.round(Number(v) || POINT_BUY_MIN), POINT_BUY_MIN, POINT_BUY_MAX)] ?? 0;
export const pointBuySpent = (base = {}) => ABILITIES.reduce((s, a) => s + pointBuyCost(base[a] ?? POINT_BUY_MIN), 0);
export const pointBuyRemaining = (base = {}) => POINT_BUY_TOTAL - pointBuySpent(base);
export const pointBuyBaseFromAbilities = (abilities = {}, bonus = {}, extraAttr = '') => Object.fromEntries(
  ABILITIES.map(a => [a, clamp((Number(abilities[a]) || 10) - (Number(bonus[a]) || 0) - (extraAttr === a ? 1 : 0), POINT_BUY_MIN, POINT_BUY_MAX)])
);

export const BASE_SPECIES = [
  { id: 'humano', nome: 'Humano', movimento: 9, tamanho: 'Médio', atributos: { for: 1, des: 1, con: 1, int: 1, sab: 1, car: 1 }, tracos: [{ nome: 'Versátil', nivel: 1, desc: 'Aumente todos os seis atributos em 1.' }, { nome: 'Inspiração Heroica', nivel: 1, desc: 'Ganhe um ponto de Inspiração ao iniciar cada dia.' }] },
  { id: 'elfo', nome: 'Elfo', movimento: 9, tamanho: 'Médio', atributos: { des: 2, int: 1 }, tracos: [{ nome: 'Visão no Escuro', nivel: 1, desc: 'Percepção no escuro até 18 metros.' }, { nome: 'Ancestralidade Feérica', nivel: 1, desc: 'Vantagem em salvaguardas contra encanto e não pode ser adormecido por magia.' }] },
  { id: 'anao', nome: 'Anão', movimento: 7.5, tamanho: 'Médio', atributos: { con: 2, for: 1 }, tracos: [{ nome: 'Visão no Escuro', nivel: 1, desc: 'Percepção no escuro até 18 metros.' }, { nome: 'Resiliência Anã', nivel: 1, desc: 'Vantagem em salvaguardas contra veneno e resistência a dano de veneno.' }] },
  { id: 'halfling', nome: 'Halfling', movimento: 7.5, tamanho: 'Pequeno', atributos: { des: 2, car: 1 }, tracos: [{ nome: 'Afortunado', nivel: 1, desc: 'Rerrole um 1 em uma jogada de d20.' }, { nome: 'Bravura', nivel: 1, desc: 'Vantagem em salvaguardas contra medo.' }] },
  { id: 'gnomo', nome: 'Gnomo', movimento: 7.5, tamanho: 'Pequeno', atributos: { int: 2, con: 1 }, escolhas: [{ id: 'atributo', nome: 'Atributo adicional', opcoes: ['for', 'des', 'car'] }, { id: 'pericia', nome: 'Perícia de espécie', opcoes: ['investigacao', 'historia', 'arcanismo'] }], tracos: [{ nome: 'Visão no Escuro', nivel: 1, desc: 'Percepção no escuro até 18 metros.' }, { nome: 'Astúcia Gnômica', nivel: 1, desc: 'Vantagem em salvaguardas de Inteligência, Sabedoria e Carisma contra magia.' }] },
  { id: 'meio-elfo', nome: 'Meio-Elfo', movimento: 9, tamanho: 'Médio', atributos: { car: 2, des: 1 }, escolhas: [{ id: 'atributo', nome: 'Atributo adicional', opcoes: ['for', 'con', 'int', 'sab'] }], tracos: [{ nome: 'Visão no Escuro', nivel: 1, desc: 'Percepção no escuro até 18 metros.' }, { nome: 'Ancestralidade Feérica', nivel: 1, desc: 'Vantagem em salvaguardas contra encanto.' }] },
  { id: 'meio-orc', nome: 'Meio-Orc', movimento: 9, tamanho: 'Médio', atributos: { for: 2, con: 1 }, tracos: [{ nome: 'Visão no Escuro', nivel: 1, desc: 'Percepção no escuro até 18 metros.' }, { nome: 'Tenacidade', nivel: 1, desc: 'Quando cair a 0 PV, volta com 1 PV uma vez por descanso longo.' }] },
  { id: 'tiefling', nome: 'Tiefling', movimento: 9, tamanho: 'Médio', atributos: { car: 2, int: 1 }, tracos: [{ nome: 'Visão no Escuro', nivel: 1, desc: 'Percepção no escuro até 18 metros.' }, { nome: 'Herança Infernal', nivel: 1, desc: 'Resistência a dano de fogo.' }] },
  { id: 'aasimar', nome: 'Aasimar', movimento: 9, tamanho: 'Médio', atributos: { car: 2, sab: 1 }, tracos: [{ nome: 'Visão no Escuro', nivel: 1, desc: 'Percepção no escuro até 18 metros.' }, { nome: 'Luz Celestial', nivel: 1, desc: 'Ação Bônus: brilhar luz por 1 minuto (1×/descanso longo).' }] }
];

export const EXTRA_SPECIES = [
  {
    id: 'elfo-drow', nome: 'Elfo (Drow)', movimento: 9, tamanho: 'Médio',
    atributos: { des: 2, car: 1 },
    escolhas: [{ id: 'atributo', nome: 'Atributo adicional', opcoes: ['int', 'sab', 'for', 'con'] }, { id: 'pericia', nome: 'Perícia de Sentidos', opcoes: ['percepcao', 'intuicao', 'sobrevivencia'] }],
    magiasBonus: [{ id: 'luzes-dancantes', nivel: 1, gratis: true }, { id: 'fogo-das-fadas', nivel: 3 }, { id: 'escuridao', nivel: 5 }],
    tracos: [
      { nome: 'Visão no Escuro', nivel: 1, desc: 'Percepção no escuro até 36 metros.' },
      { nome: 'Ancestralidade Feérica', nivel: 1, desc: 'Vantagem em salvaguardas contra encanto e não pode ser adormecido por magia.' },
      { nome: 'Magia de Linhagem Drow', nivel: 1, desc: 'Conjura Luzes Dançantes sem gasto (1×/descanso longo); Fogo das Fadas e Escuridão pelos níveis indicados.' },
      { nome: 'Sensibilidade à Luz Solar', nivel: 1, desc: 'Desvantagem em jogadas de ataque e testes de Percepção sob luz solar direta.' }
    ]
  },
  {
    id: 'gnomo-profundezas', nome: 'Gnomo das Profundezas (Svirfneblin)', movimento: 7.5, tamanho: 'Pequeno',
    atributos: { con: 2, des: 1 },
    escolhas: [{ id: 'atributo', nome: 'Atributo adicional', opcoes: ['int', 'sab', 'for', 'car'] }, { id: 'pericia', nome: 'Perícia de Sentidos', opcoes: ['percepcao', 'intuicao', 'sobrevivencia'] }],
    magiasBonus: [{ id: 'cegueira-surdez', nivel: 1, gratis: true }, { id: 'borrão', nivel: 3 }, { id: 'disfarcar-se', nivel: 3 }, { id: 'nao-deteccao', nivel: 5 }],
    tracos: [
      { nome: 'Visão no Escuro', nivel: 1, desc: 'Percepção no escuro até 36 metros.' },
      { nome: 'Astúcia Gnômica', nivel: 1, desc: 'Vantagem em salvaguardas de Inteligência, Sabedoria e Carisma contra magia.' },
      { nome: 'Magia de Linhagem Profunda', nivel: 1, desc: 'Conjura Cegueira/Surdez sem gasto (1×/descanso longo); Borrão, Disfarçar-se e Não Detecção pelos níveis indicados.' },
      { nome: 'Esquiva Sobrenatural', nivel: 1, desc: 'Reação: reduz dano de um ataque que errou você em 1d6 + nível.' }
    ]
  }
];

const CLASSES_BASE = [
  { id: 'barbaro', nome: 'Bárbaro', dadoVida: 12, principal: 'for', salvaguardas: ['for', 'con'], conjuracao: null, armaduras: 'Leves e médias, escudos', armas: 'Simples e marciais', tracos: [{ nome: 'Fúria', nivel: 1, desc: 'Ação Bônus: +2 no dano corpo a corpo, vantagem em FOR e resistência a dano físico por 2 rodadas.' }] },
  { id: 'bardo', nome: 'Bardo', dadoVida: 8, principal: 'car', salvaguardas: ['des', 'car'], conjuracao: 'completa', armaduras: 'Leves', armas: 'Simples, pistolas, espadas curtas, rapieiras', tracos: [{ nome: 'Inspiração Bárdica', nivel: 1, desc: 'Use Inspiração para adicionar um dado d6 a um teste, ataque ou salvaguarda.' }] },
  { id: 'bruxo', nome: 'Bruxo', dadoVida: 8, principal: 'car', salvaguardas: ['sab', 'car'], conjuracao: 'pacto', armaduras: 'Leves', armas: 'Simples', tracos: [{ nome: 'Pacto Mágico', nivel: 1, desc: 'Seu patrono concede magias e um benefício sobrenatural.' }] },
  { id: 'clerigo', nome: 'Clérigo', dadoVida: 8, principal: 'sab', salvaguardas: ['sab', 'car'], conjuracao: 'completa', armaduras: 'Leves, médias, pesadas e escudos', armas: 'Simples e marciais', tracos: [{ nome: 'Canalizar Divindade', nivel: 1, desc: 'Canalize energia divina para expulsar mortos-vivos ou curar aliados.' }] },
  { id: 'druida', nome: 'Druida', dadoVida: 8, principal: 'sab', salvaguardas: ['int', 'sab'], conjuracao: 'completa', armaduras: 'Leves e médias (não metálicas), escudos', armas: 'Simples', tracos: [{ nome: 'Forma Selvagem', nivel: 2, desc: 'Transforme-se em uma fera usando espaços de magia.' }] },
  { id: 'guerreiro', nome: 'Guerreiro', dadoVida: 10, principal: 'for', salvaguardas: ['for', 'con'], conjuracao: null, armaduras: 'Todas e escudos', armas: 'Simples e marciais', tracos: [{ nome: 'Segundo Fôlego', nivel: 1, desc: 'Ação Bônus: cure 1d10 + nível de guerreiro (1×/descanso curto).' }] },
  { id: 'monge', nome: 'Monge', dadoVida: 8, principal: 'des', salvaguardas: ['for', 'des'], conjuracao: null, armaduras: 'Nenhuma', armas: 'Simples e bastões', tracos: [{ nome: 'Artes Marciais', nivel: 1, desc: 'Use DES para ataques desarmados e adicione 1d4 + DES ao dano.' }] },
  { id: 'paladino', nome: 'Paladino', dadoVida: 10, principal: 'for', salvaguardas: ['sab', 'car'], conjuracao: 'metade', armaduras: 'Todas e escudos', armas: 'Simples e marciais', tracos: [{ nome: 'Cura pelas Mãos', nivel: 1, desc: 'Toque uma criatura e cure 1d5 por ponto de Paladino (10×/descanso longo).' }] },
  { id: 'ranger', nome: 'Patrulheiro', dadoVida: 10, principal: 'des', salvaguardas: ['for', 'des'], conjuracao: 'metade', armaduras: 'Leves e médias, escudos', armas: 'Simples e marciais', tracos: [{ nome: 'Explorador Natural', nivel: 1, desc: 'Vantagem em testes de Sobrevivência e Percepção em terreno natural.' }] },
  { id: 'ladino', nome: 'Ladino', dadoVida: 8, principal: 'des', salvaguardas: ['des', 'int'], conjuracao: null, armaduras: 'Leves', armas: 'Simples, adagas, espadas curtas, arcos curtos', tracos: [{ nome: 'Ataque Furtivo', nivel: 1, desc: 'Adicione 1d6 de dano quando atacar com vantagem ou aliado adjacente.' }] },
  { id: 'mago', nome: 'Mago', dadoVida: 6, principal: 'int', salvaguardas: ['int', 'sab'], conjuracao: 'completa', armaduras: 'Nenhuma', armas: 'Adagas, dardos, bordões', tracos: [{ nome: 'Recuperação Arcana', nivel: 1, desc: 'Recupere espaços de magia em um descanso curto (1×/dia).' }] },
  { id: 'feiticeiro', nome: 'Feiticeiro', dadoVida: 6, principal: 'car', salvaguardas: ['con', 'car'], conjuracao: 'completa', armaduras: 'Nenhuma', armas: 'Simples', tracos: [{ nome: 'Fonte de Magia', nivel: 1, desc: 'Pontos de magia para metamagia e recuperar espaços.' }] }
];
export const BASE_CLASSES = CLASSES_BASE;

// Espaços de magia por nível de classe (coluna = nível da magia 1..9)
export const SPELL_SLOTS = {
  1: [[], [2], [3], [4], [4], [4], [4], [4], [4], [4]],
  2: [[], [2], [3], [4, 2], [4, 3], [4, 3], [4, 3, 1], [4, 3, 2], [4, 3, 3, 1], [4, 3, 3, 2]],
  3: [[], [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2]],
  4: [[], [], [2], [3], [3, 1], [3, 2], [3, 3, 1], [3, 3, 2, 1], [3, 3, 3, 2, 1], [3, 3, 3, 3, 2, 1]]
};

export const __EX_SUBS = [
  ['mago', { id: 'cronurgia', nome: 'Cronurgia', intro: 'Você manipula o fluxo do tempo,,aos poucos e com cuidado, para desviar golpes e apressar o fim dos inimigos.', caracteristicas: [
    { nome: 'Aceleração Cronal', nivel: 3, desc: 'Ao conjurar uma magia de 1º nível ou superior, ganhe Ação Bônus para se mover ou Desengajar até o fim do turno (1×/descanso longo).' },
    { nome: 'Mudança Cronal', nivel: 6, desc: 'Reação quando uma criatura que você vê errar um ataque: force a rerrolagem (1×/descanso longo).' },
    { nome: 'Estase', nivel: 10, desc: 'Ação: escolha uma criatura a até 18 metros; ela fica imóvel e incapaz de agir até o fim do próximo turno (salvaguarda de SAB, CD da sua magia; 1×/descanso longo).' },
    { nome: 'Sobrevivente do Tempo', nivel: 14, desc: 'Vantagem em salvaguardas e testes contra efeitos de envelhecimento e viagem temporal.' }
  ] }],
  ['guerreiro', { id: 'campeao', nome: 'Campeão', intro: 'Você é um lutador implacável que busca o golpe decisivo.', caracteristicas: [
    { nome: 'Crítico Aprimorado', nivel: 3, desc: 'Seu ataque crítico com arma acontece em 19 ou 20 no d20.' },
    { nome: 'Vigor Heroico', nivel: 7, desc: 'Ganhe 1 novo uso de Segundo Fôlego e recupere 1 PV por descanso curto por nível de Campeão.' },
    { nome: 'Crítico Superior', nivel: 15, desc: 'Ataque crítico em 18, 19 ou 20.' },
    { nome: 'Vigor Indomável', nivel: 18, desc: 'Recupere 1d10 + nível de CON ao usar Segundo Fôlego.' }
  ] }],
  ['ladino', { id: 'assassino', nome: 'Assassino', intro: 'Você transforma o silêncio e a surpresa em arma.', caracteristicas: [
    { nome: 'Iniciativa Especial', nivel: 3, desc: 'Vantagem em jogadas de iniciativa e ataques contra criaturas que ainda não agiram no combate.' },
    { nome: 'Golpe Mortal', nivel: 9, desc: 'Ao acertar uma criatura Surpreendida, o ataque é um acerto crítico.' }
  ] }],
  ['clerigo', { id: 'dominio-da-vida', nome: 'Domínio da Vida', intro: 'Você canaliza a luz que restaura e protege.', caracteristicas: [
    { nome: 'Discípulo da Vida', nivel: 3, desc: 'Magias de cura curam +2 + nível do clérigo.' },
    { nome: 'Mãos Protetoras', nivel: 6, desc: 'Ação Bônus: imponha resistência a dano a um aliado por 1 rodada (nº de usos = mod SAB/descanso longo).' }
  ] }]
];

export const BASE_SUBCLASSES = {
  mago: [{ id: 'evocacao', nome: 'Evocação', intro: 'Você domina magias que causam dano direto.', caracteristicas: [{ nome: 'Evocação Potente', nivel: 2, desc: 'Adicione seu bônus de INT ao dano de magias de evocação.' }] }],
  bardo: [{ id: 'valor', nome: 'Colégio do Valor', intro: 'Você canta para inspirar coragem e fortalecer aliados.', caracteristicas: [{ nome: 'Ímpeto Marcial', nivel: 3, desc: 'Proficiência em armaduras médias e escudos.' }] }],
  bruxo: [{ id: 'grande-antigo', nome: 'O Grande Antigo', intro: 'Seu patrono sussurra segredos de além do tempo.', caracteristicas: [{ nome: 'Expansão dos Conhecimentos', nivel: 1, desc: 'Ganhe proficiência em Arcanismo e História.' }] }]
};

export const BASE_FEATS = [
  { id: 'iniciativa', nome: 'Iniciativa', desc: 'Vantagem em jogadas de iniciativa.' },
  { id: 'ator', nome: 'Ator', desc: '+1 em CAR (máx. 20); vantagem em Enganação e Atuação para imitar alguém.' },
  { id: 'resiliente', nome: 'Resiliente', desc: '+1 em um atributo e proficiência em uma salvaguarda.' },
  { id: 'sintonizador', nome: 'Sintonizador', desc: 'Pode se sintonizar com até 4 itens mágicos e os troca em 1 minuto.' },
  { id: 'duelista', nome: 'Duelista', desc: '+2 no dano com arma corpo a corpo empunhada em uma mão sem outra arma.' },
  { id: 'atirador', nome: 'Atirador de Elite', desc: 'Ignora cobertura parcial e vantagem em ataques à distância a mais de 9 metros.' },
  { id: 'alerta', nome: 'Alerta', desc: '+5 na iniciativa e não fica Surpreendido enquanto estiver consciente.' },
  { id: 'magia-de-guerra', nome: 'Iniciado em Magia de Guerra', desc: 'Conjura duas magias de 1º nível sem gasto (1×/descanso longo).' }
];

export const BASE_BACKGROUNDS = [
  { id: 'acolito', nome: 'Acolito', atributos: { int: 2, sab: 1, car: 1 }, pericias: ['religiao', 'historia'], equipamento: 'Símbolo sagrado, pergaminhos, 15 PO' },
  { id: 'criminoso', nome: 'Criminoso', atributos: { des: 2, car: 1, int: 1 }, pericias: ['enganação', 'furtividade'], equipamento: 'Kit de ladrão, 15 PO' },
  { id: 'soldado', nome: 'Soldado', atributos: { for: 2, con: 1, car: 1 }, pericias: ['atletismo', 'intimidacao'], equipamento: 'Insígnia, 15 PO' },
  { id: 'sage', nome: 'Sábio', atributos: { int: 2, sab: 1, for: 1 }, pericias: ['arcanismo', 'historia'], equipamento: 'Livros, tinta, 15 PO' },
  { id: 'folk-hero', nome: 'Herói do Povo', atributos: { for: 1, des: 1, car: 2 }, pericias: ['atencao', 'persuasao'], equipamento: 'Instrumento, 15 PO' },
  { id: 'artesao', nome: 'Artesão', atributos: { for: 1, des: 2, int: 1 }, pericias: ['investigacao', 'atencao'], equipamento: 'Kit de ferramentas, 15 PO' }
];

export const EXTRA_SPELLS = [
  { id: 'luzes-dancantes', nome: 'Luzes Dançantes', nivel: 0, escola: 'Conjuração', tempo: 'Ação', alcance: '18 metros', componentes: 'V, S, M', duracao: 'Instantânea', classes: ['mago', 'feiticeiro'], descricao: 'Fagulhas de luz dançam até 18 metros e iluminam o local; cada criatura no espaço faz salvaguarda de DES ou sofre 1d4 de dano de fogo.' },
  { id: 'fogo-das-fadas', nome: 'Fogo das Fadas', nivel: 1, escola: 'Evocação', tempo: 'Ação', alcance: '18 metros', componentes: 'V, S', duracao: 'Instantânea', classes: ['mago', 'feiticeiro'], descricao: 'Chamas azuis envolvem uma criatura: 3d6 de dano de fogo e desvantagem no próximo ataque (salvaguarda de DES reduz metade).' },
  { id: 'escuridao', nome: 'Escuridão', nivel: 2, escola: 'Necromancia', tempo: 'Ação', alcance: '18 metros', componentes: 'V, M', duracao: 'Concentração, até 10 min', classes: ['mago', 'feiticeiro', 'bruxo'], descricao: 'Escuridão mágica preenche uma esfera de 9 metros; luz não a atravessa e Visão no Escuro não funciona nela.' }
];

export const EXTRA_SPELLS2 = [
  { id: 'cegueira-surdez', nome: 'Cegueira/Surdez', nivel: 2, escola: 'Necromancia', tempo: 'Ação', alcance: '18 metros', componentes: 'V', duracao: 'Concentração, até 1 min', classes: ['mago', 'feiticeiro', 'clerigo'], descricao: 'A criatura fica Cega e Surda até o fim da magia (salvaguarda de CON anula).' },
  { id: 'borrão', nome: 'Borrão', nivel: 2, escola: 'Ilusão', tempo: 'Ação', alcance: 'Toque', componentes: 'V, S', duracao: 'Concentração, até 1 min', classes: ['mago', 'feiticeiro'], descricao: 'Você ou uma criatura tocada fica Invisível até atacar ou conjurar magia.' },
  { id: 'disfarcar-se', nome: 'Disfarçar-se', nivel: 2, escola: 'Ilusão', tempo: 'Ação', alcance: 'Toque', componentes: 'V, S', duracao: 'Concentração, até 1 h', classes: ['bardo', 'mago', 'feiticeiro'], descricao: 'Altera a aparência de uma criatura ou objeto a até 18 metros.' },
  { id: 'nao-deteccao', nome: 'Não Detecção', nivel: 3, escola: 'Abjuração', tempo: 'Ação', alcance: 'Toque', componentes: 'V, S, M', duracao: 'Concentração, até 24 h', classes: ['bardo', 'clerigo', 'mago', 'feiticeiro'], descricao: 'A criatura não pode ser detectada por magias de adivinhação nem por sentidos sobrenaturais.' }
];

export const __EX_GEAR = [
  { id: 'manto-sussurro-roubado', nome: 'Manto do Sussurro Roubado', categoria: 'Itens Mágicos', qtd: 1, peso: 1, custo: 'Raro', reqSint: true, equipado: false, bonusPericia: { furtividade: 2 }, efeito: 'Vantagem em testes de Furtividade e +2 em Furtividade enquanto estiver sintonizado.' }
];

export const __EX_POT = [
  { id: 'pocao-cura', nome: 'Poção de Cura', categoria: 'Poções', qtd: 1, peso: 0.5, custo: '50 PO', efeito: 'Cure 2d4+2 PV.' },
  { id: 'pocao-cura-maior', nome: 'Poção de Cura Maior', categoria: 'Poções', qtd: 1, peso: 0.5, custo: '150 PO', efeito: 'Cure 4d4+4 PV.' },
  { id: 'pocao-cura-suprema', nome: 'Poção de Cura Suprema', categoria: 'Poções', qtd: 1, peso: 0.5, custo: '600 PO', efeito: 'Cure 8d4+8 PV.' },
  { id: 'pocao-forca-gigante', nome: 'Poção de Força de Gigante', categoria: 'Poções', qtd: 1, peso: 0.5, custo: '100 PO', efeito: 'FOR = 21 por 1 hora.' },
  { id: 'pocao-velocidade', nome: 'Poção de Velocidade', categoria: 'Poções', qtd: 1, peso: 0.5, custo: '200 PO', efeito: 'Ação extra e +2 CA por 1 minuto.' },
  { id: 'pocao-invisibilidade', nome: 'Poção de Invisibilidade', categoria: 'Poções', qtd: 1, peso: 0.5, custo: '150 PO', efeito: 'Invisível por 1 hora.' },
  { id: 'pocao-respirar-agua', nome: 'Poção de Respirar na Água', categoria: 'Poções', qtd: 1, peso: 0.5, custo: '100 PO', efeito: 'Respira debaixo d’água por 1 hora.' },
  { id: 'pocao-resistencia-fogo', nome: 'Poção de Resistência a Fogo', categoria: 'Poções', qtd: 1, peso: 0.5, custo: '100 PO', efeito: 'Resistência a dano de fogo por 1 hora.' },
  { id: 'pocao-resistencia-veneno', nome: 'Poção de Resistência a Veneno', categoria: 'Poções', qtd: 1, peso: 0.5, custo: '100 PO', efeito: 'Resistência a dano de veneno por 1 hora.' },
  { id: 'pocao-heroismo', nome: 'Poção de Heroísmo', categoria: 'Poções', qtd: 1, peso: 0.5, custo: '150 PO', efeito: 'Vantagem em todas as jogadas de ataque e salvaguardas por 1 minuto.' },
  { id: 'pocao-vigor', nome: 'Poção de Vigor', categoria: 'Poções', qtd: 1, peso: 0.5, custo: '90 PO', efeito: 'Recupere 1d8 + 3 PV temporários.' },
  { id: 'pocao-sonho', nome: 'Poção do Sonho', categoria: 'Poções', qtd: 1, peso: 0.5, custo: '100 PO', efeito: 'A criatura adormece por 1 hora (salvaguarda de SAB anula).' },
  { id: 'pocao-antidoto', nome: 'Antídoto', categoria: 'Poções', qtd: 1, peso: 0.5, custo: '50 PO', efeito: 'Vantagem em salvaguardas contra veneno por 1 hora.' },
  { id: 'kit-disfarce', nome: 'Kit de Disfarce', categoria: 'Kits e Instrumentos', qtd: 1, peso: 3, custo: '25 PO', efeito: 'Permite criar disfarces com maquiagem, perucas e roupas.' },
  { id: 'kit-veneno', nome: 'Kit de Veneno', categoria: 'Kits e Instrumentos', qtd: 1, peso: 2, custo: '50 PO', efeito: 'Permite preparar venenos e aplicar em armas (salvaguarda de CON).' },
  { id: 'kit-ladrao', nome: 'Kit de Ladrão', categoria: 'Kits e Instrumentos', qtd: 1, peso: 2, custo: '25 PO', efeito: 'Ganhe proficiência em Prestidigitação e Furtividade ao usar.' },
  { id: 'kit-primeiros-socorros', nome: 'Kit de Primeiros Socorros', categoria: 'Kits e Instrumentos', qtd: 1, peso: 2, custo: '10 PO', efeito: 'Estabilizar uma criatura em 1 minuto sem teste de Medicina.' },
  { id: 'kit-ferramentas', nome: 'Kit de Ferramentas de Artesão', categoria: 'Kits e Instrumentos', qtd: 1, peso: 5, custo: '15 PO', efeito: 'Ferramentas para reparar e construir objetos.' }
];

export function buildCharacter(input = {}) {
  const build = {
    speciesId: 'humano',
    classes: [{ id: 'guerreiro', level: 1 }],
    abilities: { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 },
    saveProfs: [],
    skillProfs: [],
    expertise: [],
    training: [],
    especie: { atributo: '', pericia: '' },
    backgroundId: '',
    feats: [],
    ...(input.build || {})
  };
  build.classes = (build.classes || []).length ? build.classes.map(c => ({ ...c, level: Number(c.level) || 1 })) : [{ id: 'guerreiro', level: 1 }];
  build.abilities = { ...{ for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 }, ...(build.abilities || {}) };
  const base = derive({ build, state: {}, inventory: [] }, {});
  const state = {
    hp: { current: base.pvMax, max: base.pvMax, temp: 0 },
    spellSlots: {},
    pactSlots: {},
    hitDice: {},
    concentration: '',
    speciesUses: {},
    dealt: { hits: [], last: 0 },
    conditions: [],
    exhaustion: 0,
    ...(input.state || {})
  };
  if (!state.spellSlots || !Object.keys(state.spellSlots).length) state.spellSlots = base.slotsDefault;
  if (!state.hitDice || !Object.keys(state.hitDice).length) state.hitDice = base.hitDiceDefault;
  return {
    id: input.id || uid(),
    ownerUid: input.ownerUid || '',
    campaignId: input.campaignId || '',
    campaignName: input.campaignName || '',
    name: input.name || 'Aventureiro',
    foto: input.foto || '',
    altura: input.altura || '',
    alinhamento: ALIGNMENTS.includes(input.alinhamento) ? input.alinhamento : 'Sem alinhamento',
    build,
    state,
    inventory: input.inventory || [],
    coins: { pc: 0, pp: 0, pe: 0, po: 0, pl: 0, ...(input.coins || {}) },
    notes: input.notes || '',
    notesList: input.notesList || [],
    criadoEm: input.criadoEm || Date.now()
  };
}

// Soma bônus de itens equipados; se reqSint, exige sintonizado.
export function itemBonus(inventory = []) {
  const bonusAtr = Object.fromEntries(ABILITIES.map(a => [a, 0]));
  const bonusPericia = {};
  const equipped = (inventory || []).filter(i => i && i.equipado && (!i.reqSint || i.sintonizado));
  for (const it of equipped) {
    for (const [a, v] of Object.entries(it.bonusAtr || {})) if (a in bonusAtr) bonusAtr[a] += Number(v) || 0;
    for (const [s, v] of Object.entries(it.bonusPericia || {})) bonusPericia[s] = (bonusPericia[s] || 0) + (Number(v) || 0);
  }
  return { bonusAtr, bonusPericia };
}

export function derive(char, compendium = {}) {
  const build = char?.build || {};
  const classes = build.classes || [];
  const totalLevel = classes.reduce((s, c) => s + (Number(c.level) || 0), 0) || 1;
  const prof = profBonus(totalLevel);
  const ib = itemBonus(char?.inventory);
  const abilities = {};
  const mods = {};
  for (const a of ABILITIES) {
    abilities[a] = clamp((Number(build.abilities?.[a]) || 10) + (ib.bonusAtr[a] || 0), 1, 30);
    mods[a] = mod(abilities[a]);
  }
  const species = (compendium.species || []).find(s => s.id === build.speciesId) || EXTRA_SPECIES.find(s => s.id === build.speciesId) || BASE_SPECIES.find(s => s.id === build.speciesId);
  const firstClass = (compendium.classes || []).find(c => c.id === classes[0]?.id) || BASE_CLASSES.find(c => c.id === classes[0]?.id);
  const saveProfs = new Set([...(build.saveProfs || []), ...(firstClass?.salvaguardas || [])]);
  const skillProfs = new Set(build.skillProfs || []);
  if (species?.escolhas) {
    for (const esc of species.escolhas) {
      if (esc.id === 'pericia' && build.especie?.pericia) skillProfs.add(build.especie.pericia);
    }
  }
  const expertise = new Set(build.expertise || []);
  const saves = Object.fromEntries(ABILITIES.map(a => [a, mods[a] + (saveProfs.has(a) ? prof : 0)]));
  const skills = Object.fromEntries(SKILLS.map(s => {
    const b = ib.bonusPericia[s.id] || 0;
    const p = skillProfs.has(s.id) ? prof * (expertise.has(s.id) ? 2 : 1) : 0;
    return [s.id, { nome: s.nome, atr: s.atr, total: mods[s.atr] + p + b, prof: !!p, expertise: expertise.has(s.id), item: b }];
  }));
  const armor = (char?.inventory || []).filter(i => i.equipado && (!i.reqSint || i.sintonizado) && (i.ca != null));
  let ca = 10 + mods.des;
  for (const a of armor) {
    if (a.caDex) {
      const lim = a.caDexMax == null ? 99 : Number(a.caDexMax);
      const candidate = Number(a.ca) + Math.min(mods.des, lim);
      ca = Math.max(ca, candidate);
    } else ca = Math.max(ca, Number(a.ca));
  }
  const initiative = mods.des + ((armor.some(a => a.desvantagemIniciativa)) ? -0 : 0);
  const dadoVida = (classes[0] && ((compendium.classes || []).find(c => c.id === classes[0].id) || BASE_CLASSES.find(c => c.id === classes[0].id))?.dadoVida) || 8;
  const pvMax = Math.max(1, (Number(char?.state?.hp?.maxBonus) || 0) + dadoVida + (totalLevel - 1) * (Math.floor(dadoVida / 2) + 1) + totalLevel * mods.con);
  const conjuradores = classes.map(c => (compendium.classes || []).find(x => x.id === c.id) || BASE_CLASSES.find(x => x.id === c.id)).filter(Boolean);
  const spellAtrId = conjuradores.find(c => c.conjuracao)?.principal || 'int';
  const passivePerception = 10 + skills.percepcao.total;
  const spellDC = 8 + prof + mods[spellAtrId];
  const spellAttack = prof + mods[spellAtrId];
  const slotsDefault = {};
  const hitDiceDefault = {};
  for (const c of classes) {
    hitDiceDefault[c.id] = (hitDiceDefault[c.id] || 0) + (Number(c.level) || 1);
    const def = conjuradores.find(x => x.id === c.id);
    const tabela = def?.conjuracao === 'completa' ? SPELL_SLOTS[1] : (def?.conjuracao === 'metade' || def?.conjuracao === 'pacto') ? SPELL_SLOTS[2] : (def?.conjuracao === 'terco' ? SPELL_SLOTS[3] : null);
    const linha = tabela?.[Math.max(1, Math.min(10, c.level))];
    if (linha) linha.forEach((n, idx) => { if (n) slotsDefault[idx + 1] = (slotsDefault[idx + 1] || 0) + n; });
  }
  return { abilities, mods, prof, totalLevel, saves, skills, ca, initiative, pvMax, passivePerception, spellDC, spellAttack, spellAtrId, slotsDefault, hitDiceDefault, itemBonus: ib, species, firstClass };
}

// Magias concedidas pela espécie conforme nível total do personagem.
export function speciesSpellsFor(char, compendium = {}) {
  const sp = (compendium.species || []).find(s => s.id === char?.build?.speciesId) || EXTRA_SPECIES.find(s => s.id === char?.build?.speciesId);
  if (!sp?.magiasBonus?.length) return [];
  const level = (char?.build?.classes || []).reduce((s, c) => s + (Number(c.level) || 0), 0) || 1;
  const spells = compendium.spells || [];
  return sp.magiasBonus.filter(m => (Number(m.nivel) || 1) <= level).map(m => {
    const spell = spells.find(s => s.id === m.id) || [...EXTRA_SPELLS, ...EXTRA_SPELLS2].find(s => s.id === m.id);
    return { ...(spell || { id: m.id, nome: m.id, nivel: 0 }), gratis: !!m.gratis, desbloqueioNivel: m.nivel };
  });
}

export function speciesCast(char, compendium = {}) {
  const d = derive(char, compendium);
  const species = d.species;
  const atr = species?.magiasBonus?.length ? (species.magiasBonus[0].atr || char?.build?.especie?.atributo || 'car') : 'car';
  return { cd: 8 + d.prof + d.mods[atr], ataque: d.prof + d.mods[atr], atributo: atr };
}

export function weaponAttack(char, item, compendium = {}) {
  const d = derive(char, compendium);
  let atr = item.atr || (item.finesse ? (d.mods.des >= d.mods.for ? 'des' : 'for') : (item.ranged ? 'des' : 'for'));
  if (item.finesse && item.atr === 'acuidade') atr = d.mods.des >= d.mods.for ? 'des' : 'for';
  const bonus = char?.build?.training?.includes('Armas Marciais') || item.proficiente !== false ? d.prof : 0;
  return { acerto: d.mods[atr] + bonus + (Number(item.acerto) || 0), bonusDano: d.mods[atr] + (Number(item.bonusDano) || 0), dano: item.dano || '', atributo: atr };
}

export function addDamage(state, valor) {
  const n = Math.max(0, Math.round(Number(valor) || 0));
  const hp = { ...(state?.hp || { current: 0, max: 0, temp: 0 }), current: Number(state?.hp?.current) || 0, temp: Number(state?.hp?.temp) || 0 };
  const absorvido = Math.min(hp.temp, n);
  hp.temp -= absorvido;
  hp.current = Math.max(0, hp.current - (n - absorvido));
  return { ...(state || {}), hp };
}

export function addHealing(state, valor) {
  const n = Math.max(0, Math.round(Number(valor) || 0));
  const hp = { ...(state?.hp || { current: 0, max: 0, temp: 0 }), current: Math.min(Number(state?.hp?.max) || Number(state?.hp?.current) || 0, (Number(state?.hp?.current) || 0) + n) };
  return { ...(state || {}), hp };
}

export function addTempHp(state, valor) {
  const n = Math.max(0, Math.round(Number(valor) || 0));
  const hp = { ...(state?.hp || { current: 0, max: 0, temp: 0 }), temp: Math.max(Number(state?.hp?.temp) || 0, n) };
  return { ...(state || {}), hp };
}

export function recordHit(state, valor) {
  const n = Math.max(0, Math.round(Number(valor) || 0));
  const dealt = { hits: [...(state?.dealt?.hits || []), { valor: n, em: Date.now() }], last: Number(state?.dealt?.last) || 0 };
  return { ...(state || {}), dealt };
}

export function newBattle(state) {
  const hits = state?.dealt?.hits || [];
  const total = hits.reduce((s, h) => s + (Number(h.valor) || 0), 0);
  return { ...(state || {}), dealt: { hits: [], last: total } };
}

export function shortRest(state) {
  return { ...(state || {}), hp: { ...(state?.hp || {}), current: Math.min((state?.hp?.max) || 0, (state?.hp?.current || 0)) } };
}

export function longRest(state) {
  const hp = { ...(state?.hp || {}), current: (state?.hp?.max) || 0, temp: 0 };
  return { ...(state || {}), hp, speciesUses: {}, concentration: '', exhaustion: Math.max(0, (state?.exhaustion || 0) - 1) };
}

export function coinsToCopper(coins = {}) {
  return (coins.pc || 0) + (coins.pp || 0) * 10 + (coins.pe || 0) * 50 + (coins.po || 0) * 100 + (coins.pl || 0) * 1000;
}

export function fromCopper(total, denom = 'po') {
  const rates = { pc: 1, pp: 10, pe: 50, po: 100, pl: 1000 };
  const r = rates[denom] || 100;
  return Math.floor(Math.max(0, total) / r);
}

export function priceToCopper(preco, moeda = 'po') {
  const rates = { pc: 1, pp: 10, pe: 50, po: 100, pl: 1000 };
  return Math.round((Number(preco) || 0) * (rates[moeda] || 100));
}
