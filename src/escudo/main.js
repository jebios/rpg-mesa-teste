import { backendLocal } from '../firebase/backend-local.js';
import { makeFirebaseBackend } from '../firebase/backend-firebase.js';
import { loadCompendium } from '../compendium/loader.js';
import { derive, uid } from '../core/rules.js';
import { esc, toast, modal, confirmar, miniatura, baixarJson } from '../ui/util.js';
import { md } from '../ui/md.js';
import { renderAuth } from '../ui/auth.js';
import { initPWA } from '../ui/pwa.js';
import { renderAba } from './tabs.js';

// Itens extras do catálogo "Itens comuns" do Escudo (não aparecem no Grimório).
export const __XT = [
  { id: 'xt-lamina-obsidiana', nome: 'Lâmina de Obsidiana', preco: 180, moeda: 'po', peso: 3, categoria: 'Itens Mágicos', descricao: 'Espada longa +1 de vidro vulcânico.' },
  { id: 'xt-amuleto-vigilia', nome: 'Amuleto da Vigília', preco: 250, moeda: 'po', peso: 0.5, categoria: 'Itens Mágicos', descricao: 'Você não precisa dormir, mas ainda precisa de descanso longo.' },
  { id: 'xt-essencia-cripta', nome: 'Essência da Cripta', preco: 90, moeda: 'po', peso: 0.2, categoria: 'Poções', descricao: 'Poção de resistência a necrótico por 1 hora.' },
  { id: 'xt-kit-cartografo', nome: 'Kit de Cartógrafo', preco: 20, moeda: 'po', peso: 2, categoria: 'Kits e Instrumentos', descricao: 'Pergaminhos, tinta e réguas para desenhar mapas.' }
];

const params = new URLSearchParams(location.search);
const demo = params.get('demo') === '1';
let backend;
try { backend = demo ? backendLocal : makeFirebaseBackend(window.FIREBASE_CONFIG); }
catch (e) { backend = backendLocal; }

export const app = {
  backend, comp: null, catalogo: [], user: null, campanhas: [], campId: localStorage.getItem('escudo_camp') || '',
  campData: null, aba: 'jogadores', tela: 'home', unsubCamp: null,
  get camp() { return app.campData?.campaign; },
  render, setAba, setCamp
};
window.App = app;

function atualizarSubCamp() {
  if (app.unsubCamp) { app.unsubCamp(); app.unsubCamp = null; }
  app.campData = null;
  if (app.campId) app.unsubCamp = backend.onCampaignData(app.campId, data => { app.campData = data; render(); });
}
function setCamp(id) {
  app.campId = id;
  localStorage.setItem('escudo_camp', id || '');
  app.tela = id ? 'campanha' : 'home';
  atualizarSubCamp();
  render();
}
function setAba(aba) { app.aba = aba; render(); }

function topbar() {
  const c = app.camp;
  return `<header class="topbar">
    <div><div class="brand">🛡 Escudo do Mestre</div><div class="sub">${c ? esc(c.nome) + ' · ' + esc(c.codigo) : (backend.isDemo ? 'Modo demo · local' : 'D&D 2024 · sincronizado')}</div></div>
    <div class="row" style="flex:none;gap:6px">
      ${c ? `<button class="btn sm" id="copiar-codigo">📋 ${esc(c.codigo)}</button><button class="btn sm" id="voltar">← Campanhas</button>` : ''}
      <span class="chip gold">${esc(app.user?.nome || '')}</span>
      <button class="icon-btn" id="sair" title="Sair">⏻</button>
    </div>
  </header>`;
}

function home() {
  const cats = ['Todos', 'Espécies', 'Classes', 'Subclasses', 'Magias', 'Itens', 'Talentos'];
  return `<div class="card">
    <h2>Suas campanhas</h2>
    <div class="row"><button class="btn primary" id="criar-sala">+ Criar sala</button><button class="btn" id="importar-comp">⬆ Importar compendio.json</button><input type="file" id="file-comp" accept=".json" class="hide"></div>
  </div>
  <div class="lista">${app.campanhas.map(c => `<div class="card item-row">
    <div class="grow"><div class="tit" style="font-size:16px">${esc(c.nome)}</div>
      <div class="small muted">Código: <b style="color:var(--gold)">${esc(c.codigo)}</b> · ${c.dmUid === app.user.uid ? 'Mestre' : 'Jogador'}</div></div>
    <button class="btn primary sm" data-entrar="${esc(c.id)}">Abrir</button>
  </div>`).join('') || '<div class="empty">Nenhuma campanha. Crie a primeira sala!</div>'}</div>
  ${boxCompendio(cats)}
  <button id="btn-instalar" class="hide">📲 Instalar app</button>`;
}

function boxCompendio(cats) {
  return `<div class="card"><h3>📚 Compêndio de Regras</h3>
    <div class="pill-tabs" id="comp-cats">${cats.map((c, i) => `<button class="${i === 0 ? 'on' : ''}" data-cc="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <div id="comp-lista"></div></div>`;
}

function pintarCompendio() {
  const el = document.getElementById('comp-lista');
  if (!el) return;
  let cat = 'Todos';
  const draw = () => {
    const c = app.comp;
    const itens = [];
    if (cat === 'Todos' || cat === 'Espécies') (c.species || []).forEach(x => itens.push([`${x.nome} · Espécie`, (x.tracos || []).map(t => t.nome + ': ' + t.desc).join('\n')]));
    if (cat === 'Todos' || cat === 'Classes') (c.classes || []).forEach(x => itens.push([`${x.nome} · Classe (d${x.dadoVida})`, `Atributo: ${x.principal} · Salvaguardas: ${(x.salvaguardas || []).join(', ')}\n${(x.tracos || []).map(t => t.nome + ': ' + t.desc).join('\n')}`]));
    if (cat === 'Todos' || cat === 'Subclasses') Object.entries(c.subclasses || {}).forEach(([cl, ss]) => ss.forEach(s => itens.push([`${s.nome} · Subclasse de ${cl}`, `${s.intro || ''}\n${(s.caracteristicas || []).map(t => `Nível ${t.nivel}: ${t.nome} — ${t.desc}`).join('\n')}`])));
    if (cat === 'Todos' || cat === 'Magias') (c.spells || []).forEach(s => itens.push([`${s.nome} · ${s.nivel === 0 ? 'Truque' : s.nivel + 'º nível'}`, `${s.escola || ''} · ${s.tempo || ''} · ${s.alcance || ''} · ${s.componentes || ''} · ${s.duracao || ''}\n${s.descricao || ''}`]));
    if (cat === 'Todos' || cat === 'Itens') (c.items || []).forEach(i => itens.push([`${i.nome} · ${i.categoria || ''}`, `${i.efeito || ''} ${i.custo || ''}`]));
    if (cat === 'Todos' || cat === 'Talentos') (c.feats || []).forEach(f => itens.push([f.nome, f.desc]));
    el.innerHTML = `<input id="busca-comp" placeholder="Buscar no compêndio…" style="margin:8px 0">
      <div class="lista" id="comp-itens"></div>`;
    const drawLista = () => {
      const q = (el.querySelector('#busca-comp').value || '').toLowerCase();
      document.getElementById('comp-itens').innerHTML = itens.filter(([t, x]) => !q || (t + x).toLowerCase().includes(q)).slice(0, 120).map(([t, x]) =>
        `<details class="item-row"><summary style="cursor:pointer;font-weight:700">${esc(t)}</summary><div class="small markdown" style="margin-top:6px;white-space:pre-wrap">${md(x)}</div></details>`
      ).join('') || '<div class="empty small">Nada encontrado.</div>';
    };
    el.querySelector('#busca-comp').oninput = drawLista;
    drawLista();
  };
  document.querySelectorAll('#comp-cats [data-cc]').forEach(b => b.onclick = () => {
    cat = b.dataset.cc;
    document.querySelectorAll('#comp-cats button').forEach(x => x.classList.toggle('on', x === b));
    draw();
  });
  draw();
}

function fichaHeader() {
  const abas = [
    ['jogadores', '👥 Jogadores'], ['combate', '⚔ Combate'], ['npcs', '🎭 NPCs'],
    ['historia', '📖 História'], ['sessao', '🗓 Sessão'], ['itens', '🎒 Itens'],
    ['mapas', '🗺 Mapas'], ['musica', '🎵 Música']
  ];
  return `<div class="card item-row"><div class="grow">
      <div style="font-weight:800;font-size:18px">${esc(app.camp?.nome || '')}</div>
      <div class="small muted">Código da sala: <b style="color:var(--gold2)">${esc(app.camp?.codigo || '')}</b> · ${(app.campData?.players || []).length} jogadores</div>
    </div></div>
    <div class="pill-tabs">${abas.map(([id, label]) => `<button class="${app.aba === id ? 'on' : ''}" data-aba="${id}">${label}</button>`).join('')}</div>`;
}

function bind() {
  document.getElementById('sair')?.addEventListener('click', async () => {
    if (backend.isDemo) return toast('No modo demo não é preciso sair.');
    await backend.signOut();
  });
  document.getElementById('voltar')?.addEventListener('click', () => setCamp(''));
  document.getElementById('copiar-codigo')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(app.camp.codigo); toast('Código copiado!'); }
    catch (_) { toast('Código: ' + app.camp.codigo); }
  });
  document.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => setAba(b.dataset.aba));
  document.querySelectorAll('[data-entrar]').forEach(b => b.onclick = () => setCamp(b.dataset.entrar));
  document.getElementById('criar-sala')?.addEventListener('click', async () => {
    const nome = await modal('Criar sala', '<div class="field"><label>Nome da campanha</label><input id="s-nome" placeholder="Ex.: A Cripta das Sombras"></div>', [
      { label: 'Cancelar', value: null }, { label: 'Criar', classe: 'primary', pegar: w => w.querySelector('#s-nome').value.trim() }
    ]);
    if (!nome) return;
    const camp = await backend.createCampaign(nome, app.user.uid);
    toast('Sala criada! Código: ' + camp.codigo);
    setCamp(camp.id);
  });
  const imp = document.getElementById('importar-comp');
  if (imp) imp.onclick = () => document.getElementById('file-comp').click();
  document.getElementById('file-comp')?.addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const obj = JSON.parse(await f.text());
      await backend.importCompendium(obj);
      app.comp = await carregarComp();
      toast('Compêndio importado.');
    } catch (err) { toast('Arquivo inválido: ' + err.message, 'err'); }
  });
  if (app.tela === 'home') pintarCompendio();
  else {
    document.querySelector('main').insertAdjacentHTML('beforeend', '<div id="aba-conteudo"></div>');
    renderAba(app.aba, app);
  }
}

export function render() {
  const root = document.getElementById('app');
  root.innerHTML = topbar() + '<main>' + (app.user ? (app.tela === 'campanha' && app.campData ? fichaHeader() : home()) : '') + '</main><button id="btn-instalar" class="hide">📲 Instalar app</button>';
  bind();
}

async function carregarComp() {
  const raw = await Promise.resolve(backend.getCompendium()).catch(() => ({}));
  const c = await loadCompendium('data');
  for (const k of ['species', 'classes', 'spells', 'items', 'feats', 'backgrounds']) {
    if (Array.isArray(raw?.[k])) c[k] = [...raw[k], ...c[k].filter(x => !raw[k].some(y => y.id === x.id))];
  }
  if (raw?.subclasses) for (const [cl, ss] of Object.entries(raw.subclasses)) {
    c.subclasses[cl] = [...ss, ...(c.subclasses[cl] || []).filter(x => !ss.some(y => y.id === x.id))];
  }
  return c;
}

async function carregarCatalogo() {
  let base = [];
  try { const r = await fetch('data/itens-comuns.json'); if (r.ok) base = await r.json(); } catch (_) {}
  const custom = (await Promise.resolve(backend.getCatalogo?.()).catch(() => [])) || [];
  const todos = [...base, ...__XT, ...custom];
  return todos.filter((x, i) => todos.findIndex(y => y.id === x.id) === i);
}

async function start() {
  await backend.init();
  app.comp = await carregarComp();
  app.catalogo = await carregarCatalogo();
  initPWA();
  backend.onAuth(user => {
    app.user = user;
    if (!user) {
      if (app.unsubCamp) { app.unsubCamp(); app.unsubCamp = null; }
      renderAuth(document.getElementById('app'), backend, 'Escudo do Mestre', u => { app.user = u; });
      return;
    }
    backend.onCampaigns(user.uid, camps => {
      app.campanhas = camps;
      if (!camps.some(c => c.id === app.campId)) { app.campId = ''; app.tela = 'home'; }
      render();
    });
    if (app.campId) app.tela = 'campanha';
    atualizarSubCamp();
  });
}
start();
