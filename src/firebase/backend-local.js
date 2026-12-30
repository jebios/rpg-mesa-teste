// Backend local (localStorage + memória) — modo demo ?demo=1, sem nuvem.
import { coinsToCopper, fromCopper, priceToCopper, uid } from '../core/rules.js';

const KEY = 'rpgmesa_local_v1';
const subs = new Map();
let state = null;
let authSubs = new Set();

function novoEstado() {
  return {
    users: [], session: null, chars: {}, campaigns: {}, dmdocs: {},
    npcs: {}, combat: {}, maps: {}, music: {}, compendium: {}, catalogo: [],
    seed: true
  };
}

function randomCode() {
  const bloco = () => Math.random().toString(36).replace(/[^a-z0-9]/g, '').toUpperCase().slice(0, 3).padEnd(3, 'X');
  return bloco() + '-' + bloco();
}

function carregar() {
  try {
    const raw = localStorage.getItem(KEY);
    state = raw ? JSON.parse(raw) : novoEstado();
    if (!state || typeof state !== 'object') state = novoEstado();
  } catch (_) { state = novoEstado(); }
  if (state.seed) semear();
}

function salvar(notificar = true) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) { /* cota */ }
  if (notificar) notificarSubs();
}

function notificarSubs() {
  for (const [, cb] of subs) {
    try { cb(); } catch (e) { console.error(e); }
  }
  const u = state.users.find(x => x.uid === state.session) || null;
  authSubs.forEach(cb => { try { cb(u); } catch (e) { console.error(e); } });
}

function semear() {
  const dm = { uid: 'demo-dm', email: 'mestre@demo.local', senha: 'demo', nome: 'Mestre Demo' };
  const jog = { uid: 'demo-jog', email: 'jogador@demo.local', senha: 'demo', nome: 'Jogador Demo' };
  state.users = [dm, jog];
  state.session = 'demo-jog';
  const campId = 'demo-camp';
  state.campaigns[campId] = {
    id: campId, nome: 'A Cripta das Sombras', codigo: 'DEMO-01',
    dmUid: dm.uid, members: { [jog.uid]: true }, criadoEm: Date.now(),
    musicaAtiva: '', plano: { titulo: 'Sessão 1 — O Portão', data: new Date().toISOString().slice(0, 10), objetivo: 'Investigar o desaparecimento no vilarejo', blocos: [], pendencias: [], recompensas: '', proxima: '' }
  };
  state.chars['demo-pc-1'] = {
    id: 'demo-pc-1', ownerUid: jog.uid, campaignId: campId, campaignName: 'A Cripta das Sombras',
    name: 'Lyra月光', foto: '', altura: '1,68 m', alinhamento: 'Neutro e Bom',
    build: {
      speciesId: 'elfo-drow', classes: [{ id: 'mago', level: 3, subclassId: 'cronurgia' }],
      abilities: { for: 8, des: 14, con: 12, int: 17, sab: 11, car: 13 },
      saveProfs: ['int', 'sab'], skillProfs: ['arcanismo', 'historia', 'percepcao'], expertise: [], training: ['Armas Simples'],
      especie: { atributo: 'car', pericia: 'percepcao' }, backgroundId: 'sage', feats: ['iniciativa']
    },
    state: { hp: { current: 16, max: 16, temp: 0 }, spellSlots: { 1: 4, 2: 2 }, pactSlots: {}, hitDice: { mago: 3 }, concentration: '', speciesUses: {}, dealt: { hits: [], last: 0 }, conditions: [], exhaustion: 0 },
    inventory: [{ uid: 'i1', itemId: 'adaga', nome: 'Adaga', categoria: 'Armas', qtd: 1, peso: 1, equipado: true, sintonizado: false, dano: '1d4', propriedades: 'Leve, Arremessável' }],
    coins: { pc: 12, pp: 3, pe: 2, po: 45, pl: 0 },
    notes: 'Lyra deixou Menzoberranzan em segredo.',
    notesList: [{ id: 'n1', titulo: 'O envelope lacrado', data: new Date().toISOString().slice(0, 10), texto: 'O mensageiro entregou um selo de cera com um símbolo de relógio partido.' }],
    criadoEm: Date.now()
  };
  state.chars['demo-pc-2'] = {
    ...JSON.parse(JSON.stringify(state.chars['demo-pc-1'])),
    id: 'demo-pc-2', ownerUid: dm.uid, name: 'Borin Ferrobrasa',
    build: { ...state.chars['demo-pc-1'].build, speciesId: 'anao', classes: [{ id: 'guerreiro', level: 3, subclassId: 'campeao' }], abilities: { for: 16, des: 10, con: 15, int: 8, sab: 12, car: 10 }, skillProfs: ['atletismo', 'intimidacao'], especie: { atributo: '', pericia: '' } },
    state: { hp: { current: 28, max: 28, temp: 0 }, spellSlots: {}, pactSlots: {}, hitDice: { guerreiro: 3 }, concentration: '', speciesUses: {}, dealt: { hits: [], last: 0 }, conditions: [], exhaustion: 0 },
    notes: ''
  };
  state.dmdocs[campId + ':notas'] = { texto: '## A Cripta das Sombras\nO vilarejo de Valebruna perdeu três moradores em uma semana.\n- O portão foi selado com runas drow.\n- Um gnome das profundezas foi visto nas proximidades.' };
  state.dmdocs[campId + ':itens'] = { itens: [{ id: 'di1', nome: 'Adaga de Obsidiana', categoria: 'Itens Mágicos', qtd: 1, peso: 1, custo: '120 PO', efeito: '+1 de bônus de ataque.' }] };
  state.npcs[campId] = [
    { id: 'npc1', nome: 'Vereador Halden', tipo: 'historia', descricao: 'Preocupado com os desaparecimentos, mas esconde um acordo antigo.', combate: {}, drops: [], loja: [] },
    { id: 'npc2', nome: 'Sentinela de Pedra', tipo: 'combate', descricao: 'Um autômato que guarda a cripta.', combate: { ca: 15, pvMax: 26, pvAtual: 26, iniciativaBonus: 1, acoes: 'Ataque: +4, 1d8+2 contundente' }, drops: [{ id: 'd1', nome: 'Fragmento de Runas', qtd: '1d3', chance: 100, peso: 0.2, descricao: 'Brilha azulado.' }], loja: [] },
    { id: 'npc3', nome: 'Boticária Nissa', tipo: 'vendedor', descricao: 'Vende poções e kits no mercado.', combate: {}, drops: [], loja: [{ id: 'l1', nome: 'Poção de Cura', preco: 50, moeda: 'po', estoque: 4, peso: 0.5, descricao: 'Cure 2d4+2 PV.' }, { id: 'l2', nome: 'Antídoto', preco: 50, moeda: 'po', estoque: 2, peso: 0.5, descricao: 'Vantagem contra veneno.' }] }
  ];
  state.combat[campId] = { ordem: [], rodada: 0, turno: 0, ativo: false };
  state.maps[campId] = [{ id: 'map1', nome: 'Planta da Cripta', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/89/Floor_plan_of_a_cellar.jpg/320px-Floor_plan_of_a_cellar.jpg', compartilhado: true, pins: [], criadoEm: Date.now() }];
  state.music[campId] = [
    { id: 'm1', titulo: 'Tensão no Portão', categoria: 'Exploração', url: 'https://actions.google.com/sounds/v1/ambiences/castle_ambience.ogg' },
    { id: 'm2', titulo: 'Combate na Cripta', categoria: 'Combate', url: 'https://actions.google.com/sounds/v1/ambiences/fireplace.ogg' }
  ];
  state.seed = false;
  salvar(false);
}

function sub(key, cb) {
  subs.set(key + ':' + Math.random(), cb);
  cb();
  return () => { for (const k of [...subs.keys()]) if (k.startsWith(key + ':')) subs.delete(k); };
}

export const backendLocal = {
  mode: 'local',
  canReset: false,
  isDemo: new URLSearchParams(location.search).get('demo') === '1',

  init() { carregar(); return Promise.resolve(); },
  currentUser() { return state.users.find(u => u.uid === state.session) || null; },
  onAuth(cb) { authSubs.add(cb); cb(this.currentUser()); return () => authSubs.delete(cb); },

  signUp(email, senha, nome) {
    const e = String(email || '').trim().toLowerCase();
    if (!e || !senha || !nome) return Promise.reject(new Error('Preencha nome, e-mail e senha.'));
    if (state.users.some(u => u.email === e)) return Promise.reject(new Error('Este e-mail já está cadastrado.'));
    const u = { uid: 'u-' + uid(), email: e, senha, nome: nome.trim() };
    state.users.push(u); state.session = u.uid; salvar();
    return Promise.resolve(u);
  },
  signIn(email, senha) {
    const e = String(email || '').trim().toLowerCase();
    const u = state.users.find(x => x.email === e && x.senha === senha);
    if (!u) return Promise.reject(new Error('E-mail ou senha incorretos.'));
    state.session = u.uid; salvar();
    return Promise.resolve(u);
  },
  signOut() { state.session = null; salvar(); return Promise.resolve(); },
  resetPassword() { return Promise.reject(new Error('Recuperação de senha disponível apenas com Firebase.')); },
  trocarUsuario(uidAlvo) {
    if (state.users.some(u => u.uid === uidAlvo)) { state.session = uidAlvo; salvar(); }
  },

  onCharacters(userUid, cb) {
    return sub('chars:' + userUid, () => cb(Object.values(state.chars).filter(c => c.ownerUid === userUid).sort((a, b) => (b.criadoEm || 0) - (a.criadoEm || 0))));
  },
  setCharacter(char) { state.chars[char.id] = JSON.parse(JSON.stringify(char)); salvar(); return Promise.resolve(char); },
  removeCharacter(id) { delete state.chars[id]; salvar(); return Promise.resolve(); },
  getCharacter(id) { return state.chars[id] || null; },

  onCampaigns(userUid, cb) {
    return sub('camps:' + userUid, () => cb(Object.values(state.campaigns).filter(c => c.dmUid === userUid || c.members?.[userUid]).sort((a, b) => (b.criadoEm || 0) - (a.criadoEm || 0))));
  },
  getCampaignByCode(codigo) {
    const c = String(codigo || '').trim().toUpperCase();
    return Object.values(state.campaigns).find(x => x.codigo.toUpperCase() === c) || null;
  },
  createCampaign(nome, userUid) {
    const id = 'c-' + uid();
    const camp = { id, nome: nome || 'Nova Campanha', codigo: randomCode(), dmUid: userUid, members: {}, criadoEm: Date.now() };
    state.campaigns[id] = camp;
    state.dmdocs[id + ':notas'] = { texto: '' };
    state.dmdocs[id + ':itens'] = { itens: [] };
    state.dmdocs[id + ':sessao'] = { titulo: '', data: new Date().toISOString().slice(0, 10), objetivo: '', blocos: [], pendencias: [], recompensas: '', proxima: '' };
    state.npcs[id] = []; state.combat[id] = { ordem: [], rodada: 0, turno: 0, ativo: false };
    state.maps[id] = []; state.music[id] = [];
    salvar();
    return Promise.resolve(camp);
  },
  joinCampaign(codigo, charId, userUid) {
    const camp = this.getCampaignByCode(codigo);
    if (!camp) return Promise.reject(new Error('Código de mesa não encontrado.'));
    camp.members = camp.members || {};
    camp.members[userUid] = true;
    if (charId && state.chars[charId]) {
      state.chars[charId].campaignId = camp.id;
      state.chars[charId].campaignName = camp.nome;
    }
    salvar();
    return Promise.resolve(camp);
  },
  setCampaign(campId, patch) {
    state.campaigns[campId] = { ...(state.campaigns[campId] || {}), ...patch };
    salvar();
  },
  onCampaignData(campId, cb) {
    return sub('camp:' + campId, () => cb({
      campaign: state.campaigns[campId] || null,
      players: Object.values(state.chars).filter(c => c.campaignId === campId),
      combat: state.combat[campId] || { ordem: [], rodada: 0, turno: 0, ativo: false },
      npcs: state.npcs[campId] || [],
      maps: state.maps[campId] || [],
      music: state.music[campId] || [],
      dmdocs: {
        notas: state.dmdocs[campId + ':notas'] || { texto: '' },
        itens: state.dmdocs[campId + ':itens'] || { itens: [] },
        sessao: state.dmdocs[campId + ':sessao'] || { titulo: '', data: '', objetivo: '', blocos: [], pendencias: [], recompensas: '', proxima: '' }
      }
    }));
  },
  setDMDoc(campId, nome, data) { state.dmdocs[campId + ':' + nome] = JSON.parse(JSON.stringify(data)); salvar(); },
  setNPC(campId, npc) {
    const list = state.npcs[campId] || (state.npcs[campId] = []);
    const i = list.findIndex(x => x.id === npc.id);
    if (i >= 0) list[i] = npc; else list.push(npc);
    salvar();
  },
  removeNPC(campId, id) { state.npcs[campId] = (state.npcs[campId] || []).filter(x => x.id !== id); salvar(); },
  setCombat(campId, dados) { state.combat[campId] = JSON.parse(JSON.stringify(dados)); salvar(); },
  setMaps(campId, maps) { state.maps[campId] = JSON.parse(JSON.stringify(maps)); salvar(); },
  setMusic(campId, tracks) { state.music[campId] = JSON.parse(JSON.stringify(tracks)); salvar(); },

  chargeCoins(campId, charId, preco, moeda = 'po') {
    const char = state.chars[charId];
    if (!char) return { ok: false, motivo: 'Personagem não encontrado.' };
    const custo = priceToCopper(preco, moeda);
    const tem = coinsToCopper(char.coins);
    if (tem < custo) return { ok: false, motivo: 'Fundos insuficientes.' };
    let resto = tem - custo;
    const moedas = ['pl', 'po', 'pe', 'pp', 'pc'];
    const valores = { pl: 1000, po: 100, pe: 50, pp: 10, pc: 1 };
    const troco = {};
    for (const m of moedas) { troco[m] = Math.floor(resto / valores[m]); resto -= troco[m] * valores[m]; }
    char.coins = troco;
    salvar();
    return { ok: true, troco, pago: custo };
  },
  deliverItem(campId, charId, item, preco = 0, moeda = 'po') {
    const char = state.chars[charId];
    if (!char) return { ok: false, motivo: 'Personagem não encontrado.' };
    let troco = null;
    if (Number(preco) > 0) {
      const res = this.chargeCoins(campId, charId, preco, moeda);
      if (!res.ok) return res;
      troco = res.troco;
    }
    const copia = { ...JSON.parse(JSON.stringify(item)), uid: uid(), equipado: false, sintonizado: false };
    char.inventory = char.inventory || [];
    char.inventory.push(copia);
    salvar();
    return { ok: true, item: copia, troco };
  },
  getCompendium() { return state.compendium || {}; },
  importCompendium(obj) { state.compendium = obj; salvar(); return Promise.resolve(obj); },
  getCatalogo() { return state.catalogo || []; },
  setCatalogo(list) { state.catalogo = list; salvar(); },
  listarUsuariosDemo() { return state.users.map(u => ({ uid: u.uid, nome: u.nome, email: u.email })); }
};
