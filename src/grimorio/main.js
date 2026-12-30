import { backendLocal } from '../firebase/backend-local.js';
import { makeFirebaseBackend } from '../firebase/backend-firebase.js';
import { loadCompendium } from '../compendium/loader.js';
import { buildCharacter, derive } from '../core/rules.js';
import { esc, toast, confirmar, miniatura } from '../ui/util.js';
import { renderAuth } from '../ui/auth.js';
import { initPWA } from '../ui/pwa.js';
import { renderAba, abrirNovoPersonagem, abrirMesa } from './tabs.js';

const params = new URLSearchParams(location.search);
const demo = params.get('demo') === '1';
let backend;
try { backend = demo ? backendLocal : makeFirebaseBackend(window.FIREBASE_CONFIG); }
catch (e) { backend = backendLocal; }

export const app = {
  backend, comp: null, user: null, chars: [], charId: localStorage.getItem('grimorio_char') || '',
  campanhas: [], campData: null, aba: 'combate', unsubCamp: null,
  get char() { return this.chars.find(c => c.id === this.charId) || null; },
  get d() { return this.char ? derive(this.char, this.comp) : null; },
  render, salvarChar, setAba, setChar
};
window.App = app;

function atualizarSubCamp() {
  const cid = app.char?.campaignId || '';
  if (app.subCampId === cid) return;
  if (app.unsubCamp) { app.unsubCamp(); app.unsubCamp = null; }
  app.subCampId = cid;
  if (cid) app.unsubCamp = backend.onCampaignData(cid, data => { app.campData = data; render(); });
  else app.campData = null;
}
function setChar(id) { app.charId = id; localStorage.setItem('grimorio_char', id || ''); atualizarSubCamp(); render(); }
function setAba(aba) { app.aba = aba; render(); }

async function salvarChar(char = app.char) {
  if (!char) return;
  char.atualizadoEm = Date.now();
  await backend.setCharacter(char);
  render();
}

function topbar() {
  const c = app.char;
  return `<header class="topbar">
    <div><div class="brand">⚔ Grimório do Aventureiro</div><div class="sub">${backend.isDemo ? 'Modo demo · local' : 'D&D 2024 · sincronizado'}</div></div>
    <div class="row" style="flex:none;gap:6px">
      ${c ? '<button class="btn sm" id="voltar">← Personagens</button>' : ''}
      <span class="chip gold">${esc(app.user?.nome || '')}</span>
      <button class="icon-btn" id="sair" title="Sair">⏻</button>
    </div>
  </header>`;
}

function home() {
  const cards = app.chars.map(c => {
    const d = derive(c, app.comp);
    const cls = (c.build.classes || []).map(x => {
      const def = (app.comp.classes || []).find(k => k.id === x.id);
      return `${def?.nome || x.id} ${x.level}`;
    }).join(' / ');
    const sp = (app.comp.species || []).find(s => s.id === c.build.speciesId)?.nome || c.build.speciesId;
    return `<div class="card item-row">
      ${c.foto ? `<img class="avatar" src="${esc(c.foto)}" alt="foto">` : '<div class="avatar center" style="display:grid;place-items:center;font-size:28px">🧙</div>'}
      <div class="grow">
        <div style="font-weight:800;font-size:17px">${esc(c.name)}</div>
        <div class="muted small">${esc(sp)} · ${esc(cls)}</div>
        <div class="small" style="margin-top:4px">${c.campaignName ? '🏰 ' + esc(c.campaignName) : '<span class="muted">Sem mesa</span>'} · PV ${c.state.hp.current}/${d.pvMax} · CA ${d.ca}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <button class="btn sm primary" data-abrir="${esc(c.id)}">Abrir</button>
        <label class="btn sm" style="cursor:pointer">📷<input type="file" accept="image/*" class="hide" data-foto="${esc(c.id)}"></label>
        <button class="icon-btn" data-del="${esc(c.id)}" title="Remover">✕</button>
      </div>
    </div>`;
  }).join('');
  return `<div class="card">
    <h2>Meus personagens</h2>
    <div class="row">
      <button class="btn primary" id="novo-pc">+ Novo personagem</button>
      <button class="btn" id="entrar-mesa">🔑 Entrar numa mesa</button>
    </div>
  </div>${cards || '<div class="empty">Nenhum personagem ainda. Crie o primeiro!</div>'}
  <div class="card"><h3>Mesas que você participa</h3>${app.campanhas.length ? app.campanhas.map(c => `<div class="chip gold" style="margin:3px">${esc(c.nome)} · ${esc(c.codigo)}</div>`).join('') : '<div class="muted small">Entre numa mesa com o código do Mestre.</div>'}</div>`;
}

function fichaHeader() {
  const c = app.char, d = app.d;
  const cls = (c.build.classes || []).map(x => (app.comp.classes || []).find(k => k.id === x.id)?.nome || x.id).join(' / ');
  const abas = [
    ['combate', '⚔ Combate'], ['ficha', '📜 Ficha'], ['magias', '✨ Magias'],
    ['tracos', '🌿 Traços'], ['talentos', '🏅 Talentos'], ['itens', '🎒 Itens'],
    ['mapas', '🗺 Mapas'], ['conta', '⚙ Conta']
  ];
  return `<div class="card item-row" style="align-items:center">
    ${c.foto ? `<img class="avatar" src="${esc(c.foto)}" alt="foto">` : '<div class="avatar center" style="display:grid;place-items:center;font-size:28px">🧙</div>'}
    <div class="grow">
      <div style="font-weight:800;font-size:19px">${esc(c.name)}</div>
      <div class="muted small">${esc((app.comp.species || []).find(s => s.id === c.build.speciesId)?.nome || c.build.speciesId)} · Nível ${d.totalLevel} ${esc(cls)}</div>
      <div class="small">${c.campaignName ? '🏰 ' + esc(c.campaignName) : '<span class="muted">Sem mesa</span>'} · PV ${c.state.hp.current}/${c.state.hp.max}</div>
    </div>
    <label class="btn sm" style="cursor:pointer">📷<input type="file" accept="image/*" class="hide" id="trocar-foto"></label>
  </div>
  <div class="pill-tabs">${abas.map(([id, label]) => `<button class="${app.aba === id ? 'on' : ''}" data-aba="${id}">${label}</button>`).join('')}</div>`;
}

function bind() {
  document.getElementById('sair')?.addEventListener('click', async () => {
    if (backend.isDemo) return toast('No modo demo não é preciso sair.');
    await backend.signOut();
  });
  document.getElementById('voltar')?.addEventListener('click', () => setChar(''));
  document.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => setAba(b.dataset.aba));
  document.getElementById('novo-pc')?.addEventListener('click', () => abrirNovoPersonagem(app, salvarChar, setChar));
  document.getElementById('entrar-mesa')?.addEventListener('click', () => abrirMesa(app, salvarChar));
  document.querySelectorAll('[data-abrir]').forEach(b => b.onclick = () => setChar(b.dataset.abrir));
  document.querySelectorAll('[data-foto]').forEach(i => i.onchange = async () => {
    const c = app.chars.find(x => x.id === i.dataset.foto);
    if (!c) return;
    c.foto = await miniatura(i.files[0]);
    await salvarChar(c);
    toast('Foto atualizada.');
  });
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    if (!await confirmar('Remover este personagem?')) return;
    await backend.removeCharacter(b.dataset.del);
    if (app.charId === b.dataset.del) setChar('');
    toast('Personagem removido.');
  });
  const tf = document.getElementById('trocar-foto');
  if (tf) tf.onchange = async () => {
    app.char.foto = await miniatura(tf.files[0]);
    await salvarChar();
    toast('Foto atualizada.');
  };
  if (app.char) renderAba(app.aba, app, salvarChar, { setChar });
}

export function render() {
  const root = document.getElementById('app');
  root.innerHTML = topbar() + '<main>' + (app.user ? (app.char ? fichaHeader() : home()) : '') + '</main><button id="btn-instalar" class="hide">📲 Instalar app</button>';
  bind();
}

async function start() {
  await backend.init();
  app.comp = await loadCompendium('data');
  initPWA();
  backend.onAuth(user => {
    app.user = user;
    if (!user) {
      if (app.unsubCamp) { app.unsubCamp(); app.unsubCamp = null; }
      renderAuth(document.getElementById('app'), backend, 'Grimório do Aventureiro', u => { app.user = u; });
      return;
    }
    backend.onCharacters(user.uid, chars => {
      app.chars = chars;
      if (app.charId && !chars.some(c => c.id === app.charId)) app.charId = '';
      atualizarSubCamp();
      render();
    });
    backend.onCampaigns(user.uid, camps => { app.campanhas = camps; render(); });
  });
}
start();
