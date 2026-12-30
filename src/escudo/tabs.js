import { derive, uid, fmt, priceToCopper } from '../core/rules.js';
import { rolarIniciativa, adicionarCombatente, removerCombatente, proximoTurno, encerrarCombate } from '../core/initiative.js';
import { rollDrop } from '../core/effects.js';
import { rollExpr } from '../core/dice.js';
import { esc, toast, modal, confirmar, promptTexto, hoje, baixarJson } from '../ui/util.js';
import { md } from '../ui/md.js';

const box = (h) => `<div class="card">${h}</div>`;
const alvo = () => document.querySelector('main') || document.getElementById('app');
const doc = (app, nome) => app.campData?.dmdocs?.[nome] || {};
const salvarDoc = async (app, nome, data) => { await app.backend.setDMDoc(app.campId, nome, data); };
const salvarCombate = async (app, dados) => { await app.backend.setCombat(app.campId, dados); };

export function renderAba(aba, app) {
  alvo().insertAdjacentHTML('beforeend', '<div id="aba-conteudo"></div>');
  const el = alvo().querySelector('#aba-conteudo');
  const mapa = {
    jogadores: [abaJogadores, bindJogadores],
    combate: [abaCombate, bindCombate],
    npcs: [abaNPCs, bindNPCs],
    historia: [abaHistoria, bindHistoria],
    sessao: [abaSessao, bindSessao],
    itens: [abaItens, bindItens],
    mapas: [abaMapas, bindMapas],
    musica: [abaMusica, bindMusica]
  };
  const [render, bind] = mapa[aba] || mapa.jogadores;
  el.innerHTML = render(app);
  if (bind) bind(el, app);
  if (aba === 'musica') pintarPlayer(app);
}

/* ------------------ JOGADORES ------------------ */
function abaJogadores(app) {
  const players = app.campData?.players || [];
  return box(`<h3>👥 Jogadores na Mesa</h3>
    ${players.length ? `<div class="lista">${players.map(c => {
      const d = derive(c, app.comp);
      const hp = c.state?.hp || { current: 0, max: d.pvMax };
      const pct = Math.max(0, Math.min(100, hp.current / Math.max(1, hp.max) * 100));
      const cls = (c.build.classes || []).map(x => (app.comp.classes || []).find(k => k.id === x.id)?.nome || x.id).join('/');
      return `<div class="card" style="background:var(--card2);margin:0">
        <div class="item-row" style="border:0;padding:0">
          ${c.foto ? `<img class="avatar" src="${esc(c.foto)}" style="width:3.4rem;height:3.4rem" alt="foto">` : '<div class="avatar center" style="width:3.4rem;height:3.4rem;display:grid;place-items:center;font-size:22px">🧙</div>'}
          <div class="grow"><div style="font-weight:800;font-size:16px">${esc(c.name)}</div>
            <div class="small muted">${esc((app.comp.species || []).find(s => s.id === c.build.speciesId)?.nome || '')} · ${esc(cls)} nível ${d.totalLevel}</div></div>
          <span class="chip red">PV ${hp.current}/${hp.max}</span>
        </div>
        <div class="hp-bar"><i style="width:${pct}%"></i></div>
        <div class="grid4" style="margin-top:8px">
          <div class="stat-box"><div class="k">CA</div><div class="v">${d.ca}</div></div>
          <div class="stat-box"><div class="k">INIC</div><div class="v">${fmt(d.initiative)}</div></div>
          <div class="stat-box"><div class="k">PERC PASS.</div><div class="v">${d.passivePerception}</div></div>
          <div class="stat-box"><div class="k">CD MAGIA</div><div class="v">${d.spellDC}</div></div>
        </div>
        <div class="row" style="margin-top:10px"><button class="btn sm primary" data-ficha="${esc(c.id)}">Ficha completa</button>
          <button class="btn sm" data-addcomb="${esc(c.id)}">+ Iniciativa</button></div>
      </div>`;
    }).join('')}</div>` : '<div class="empty">Nenhum jogador entrou nesta mesa ainda. Compartilhe o código ' + esc(app.camp?.codigo) + '.</div>'}
  </div>`);
}

function bindJogadores(el, app) {
  el.querySelectorAll('[data-ficha]').forEach(b => b.onclick = () => {
    const c = app.campData.players.find(x => x.id === b.dataset.ficha);
    if (!c) return;
    const d = derive(c, app.comp);
    modal('Ficha de ' + c.name, `<div class="grid3">${['for','des','con','int','sab','car'].map(a => `<div class="stat-box"><div class="k">${a.toUpperCase()}</div><div class="v">${c.build.abilities[a]}</div><div class="m">${fmt(d.mods[a])}</div></div>`).join('')}</div>
      <div class="sep"></div><p><b>PV</b> ${c.state.hp.current}/${c.state.hp.max} · <b>CA</b> ${d.ca} · <b>Inic.</b> ${fmt(d.initiative)} · <b>CD</b> ${d.spellDC} · <b>Perc. passiva</b> ${d.passivePerception}</p>
      <p class="small">Perícias: ${Object.values(d.skills).filter(s => s.prof).map(s => s.nome + ' ' + fmt(s.total)).join(', ') || '—'}</p>
      <p class="small">Moedas: PL ${c.coins.pl||0} · PO ${c.coins.po||0} · PE ${c.coins.pe||0} · PP ${c.coins.pp||0} · PC ${c.coins.pc||0}</p>
      <h4>Inventário</h4><div class="small">${(c.inventory || []).map(i => esc(i.nome) + (i.qtd>1?' ×'+i.qtd:'') + (i.equipado?' (equipado)':'')).join(', ') || 'Vazio'}</div>
      ${c.notes ? '<h4>Notas</h4><div class="small">' + esc(c.notes) + '</div>' : ''}
      ${(c.notesList || []).length ? '<h4>Anotações</h4>' + c.notesList.map(n => `<div class="small"><b>${esc(n.titulo)}</b> (${esc(n.data)}): ${esc(n.texto)}</div>`).join('') : ''}`);
  });
  el.querySelectorAll('[data-addcomb]').forEach(b => b.onclick = async () => {
    const c = app.campData.players.find(x => x.id === b.dataset.addcomb);
    const d = derive(c, app.comp);
    const comb = { ...(app.campData.combat || { ordem: [] }) };
    if ((comb.ordem || []).some(x => x.ref === 'pc:' + c.id)) return toast('Já está na iniciativa.');
    await salvarCombate(app, adicionarCombatente(comb, { ref: 'pc:' + c.id, nome: c.name, tipo: 'pc', iniciativa: 10 + d.initiative, desempate: d.initiative }));
    toast(c.name + ' adicionado à iniciativa.');
  });
}

/* ------------------ COMBATE ------------------ */
function abaCombate(app) {
  const comb = app.campData?.combat || { ordem: [], rodada: 0, turno: 0, ativo: false };
  const players = app.campData?.players || [];
  const npcs = (app.campData?.npcs || []).filter(n => n.tipo === 'combate');
  const disponiveis = [
    ...players.map(c => ({ ref: 'pc:' + c.id, nome: c.name, tipo: 'pc', bonus: derive(c, app.comp).initiative })),
    ...npcs.map(n => ({ ref: 'npc:' + n.id, nome: n.nome, tipo: 'npc', bonus: Number(n.combate?.iniciativaBonus) || 0 }))
  ];
  return box(`<h3>⚔ Iniciativa</h3>
    <div class="row"><button class="btn primary" id="rolar-inic">🎲 Rolar iniciativa</button>
      <button class="btn" id="prox-turno">Próximo turno →</button>
      <button class="btn danger" id="encerrar-comb">Encerrar combate</button></div>
    <p class="small muted" style="margin-top:8px">Rodada ${comb.rodada || 0} · ${(comb.ordem || []).length} combatentes</p>
    ${(comb.ordem || []).length ? `<div class="lista">${comb.ordem.map((o, i) => `<div class="item-row" style="${i === comb.turno ? 'border-color:var(--gold);background:#2b2a20' : ''}">
      <span class="chip ${o.tipo === 'pc' ? 'blue' : 'red'}">${o.iniciativa}</span>
      <span class="grow"><b>${esc(o.nome)}</b> ${i === comb.turno ? '<span class="chip gold">Turno atual</span>' : ''}</span>
      <button class="icon-btn" data-remcomb="${esc(o.ref)}">✕</button></div>`).join('')}</div>` : '<div class="empty">Monte a ordem e role a iniciativa.</div>'}
  </div>`) + box(`<h3>Combatentes disponíveis</h3><div class="lista">${disponiveis.map(x => `<div class="item-row">
    <span class="chip ${x.tipo === 'pc' ? 'blue' : 'red'}">${fmt(x.bonus)}</span><span class="grow">${esc(x.nome)}</span>
    <button class="btn sm" data-add="${esc(x.ref)}">+ Adicionar</button></div>`).join('') || '<div class="muted small">Nenhum.</div>'}</div>`) + box(`<h3>PV dos NPCs em Combate</h3><div class="lista">${npcs.map(n => {
    const cb = n.combate || {};
    return `<div class="item-row"><span class="grow"><b>${esc(n.nome)}</b> <span class="small muted">CA ${cb.ca ?? '—'} · ${esc(cb.acoes || '')}</span></span>
      <button class="btn sm danger" data-npchp="${esc(n.id)}:-5">−5</button>
      <button class="btn sm" data-npchp="${esc(n.id)}:5">+5</button>
      <span class="chip red">${cb.pvAtual ?? cb.pvMax ?? 0}/${cb.pvMax ?? 0}</span></div>`;
  }).join('') || '<div class="muted small">Nenhum NPC de combate.</div>'}</div>`);
}

function bindCombate(el, app) {
  const comb = () => ({ ...(app.campData?.combat || { ordem: [] }) });
  el.querySelector('#rolar-inic').onclick = async () => {
    const bonus = {};
    (app.campData?.players || []).forEach(c => { bonus['pc:' + c.id] = derive(c, app.comp).initiative; });
    (app.campData?.npcs || []).forEach(n => { bonus['npc:' + n.id] = Number(n.combate?.iniciativaBonus) || 0; });
    const base = comb().ordem.length ? comb() : { ordem: [
      ...(app.campData?.players || []).map(c => ({ ref: 'pc:' + c.id, nome: c.name, tipo: 'pc' })),
      ...(app.campData?.npcs || []).filter(n => n.tipo === 'combate').map(n => ({ ref: 'npc:' + n.id, nome: n.nome, tipo: 'npc' }))
    ] };
    if (!base.ordem.length) return toast('Adicione combatentes primeiro.', 'err');
    await salvarCombate(app, rolarIniciativa(base, bonus));
    toast('Iniciativa rolada!');
  };
  el.querySelector('#prox-turno').onclick = () => salvarCombate(app, proximoTurno(comb()));
  el.querySelector('#encerrar-comb').onclick = async () => {
    if (!await confirmar('Encerrar o combate?')) return;
    await salvarCombate(app, encerrarCombate()); toast('Combate encerrado.');
  };
  el.querySelectorAll('[data-remcomb]').forEach(b => b.onclick = () => salvarCombate(app, removerCombatente(comb(), b.dataset.remcomb)));
  el.querySelectorAll('[data-add]').forEach(b => b.onclick = async () => {
    const ref = b.dataset.add;
    const [tipo, id] = ref.split(':');
    const nome = tipo === 'pc' ? app.campData.players.find(c => c.id === id)?.name : app.campData.npcs.find(n => n.id === id)?.nome;
    if (!nome) return;
    if (comb().ordem.some(x => x.ref === ref)) return toast('Já está na iniciativa.');
    const bonus = tipo === 'pc' ? derive(app.campData.players.find(c => c.id === id), app.comp).initiative : Number(app.campData.npcs.find(n => n.id === id)?.combate?.iniciativaBonus) || 0;
    await salvarCombate(app, adicionarCombatente(comb(), { ref, nome, tipo, iniciativa: 10 + bonus, desempate: bonus }));
  });
  el.querySelectorAll('[data-npchp]').forEach(b => b.onclick = async () => {
    const [id, delta] = b.dataset.npchp.split(':');
    const npcs = app.campData.npcs.map(n => {
      if (n.id !== id) return n;
      const cb = { ...(n.combate || {}) };
      cb.pvAtual = Math.max(0, Math.min(Number(cb.pvMax) || 0, (Number(cb.pvAtual ?? cb.pvMax) || 0) + Number(delta)));
      return { ...n, combate: cb };
    });
    await app.backend.setNPC(app.campId, npcs.find(n => n.id === id));
  });
}

/* ------------------ NPCS ------------------ */
function abaNPCs(app) {
  const npcs = app.campData?.npcs || [];
  const players = app.campData?.players || [];
  return box(`<h3>🎭 NPCs</h3><button class="btn primary" id="novo-npc">+ Novo NPC</button>
    <div class="lista" style="margin-top:10px">${npcs.map(n => {
      const cb = n.combate || {};
      const tipoChip = { historia: 'blue', combate: 'red', vendedor: 'green' }[n.tipo] || '';
      const drops = (n.drops || []).map(d => `${esc(d.nome)} ×${esc(d.qtd)} (${d.chance ?? 100}%)`).join(', ');
      return `<div class="card" style="background:var(--card2);margin:0"><div class="item-row" style="border:0;padding:0">
          <div class="grow"><div class="tit" style="font-size:16px">${esc(n.nome)} <span class="chip ${tipoChip}">${esc(n.tipo)}</span></div>
            <div class="small muted" style="white-space:pre-wrap">${esc(n.descricao || '')}</div></div>
          <button class="btn sm" data-editnpc="${esc(n.id)}">Editar</button>
          <button class="icon-btn" data-delnpc="${esc(n.id)}">✕</button></div>
        ${n.tipo === 'combate' ? `<div class="sep"></div><div class="row" style="align-items:center">
            <span class="chip red">PV ${cb.pvAtual ?? cb.pvMax ?? 0}/${cb.pvMax ?? 0}</span>
            <span class="chip">CA ${cb.ca ?? '—'}</span>
            <button class="btn sm danger" data-dano-npc="${esc(n.id)}:5">−5</button>
            <button class="btn sm" data-cura-npc="${esc(n.id)}:5">+5</button>
            <button class="btn sm" data-ini-npc="${esc(n.id)}">🎲 Iniciativa</button>
          </div><div class="small muted" style="margin-top:6px">${esc(cb.acoes || '')}</div>` : ''}
        ${drops ? `<div class="small" style="margin-top:6px">🎁 Drops: ${drops}</div>
          <button class="btn sm primary" data-rolar-drop="${esc(n.id)}" style="margin-top:6px">🎲 Rolar / Entregar drop</button>` : ''}
        ${n.tipo === 'vendedor' ? `<div class="sep"></div><h4>Loja</h4>
          ${(n.loja || []).map((l, i) => `<div class="item-row" style="padding:6px 8px"><div class="grow"><div class="tit">${esc(l.nome)}</div>
            <div class="small muted">${l.preco} ${esc(l.moeda || 'po')}${l.estoque != null ? ' · estoque ' + l.estoque : ''} · ${esc(l.descricao || '')}</div></div>
            <button class="btn sm" data-vender="${esc(n.id)}:${i}" ${l.estoque === 0 ? 'disabled' : ''}>Vender</button></div>`).join('') || '<div class="small muted">Sem itens à venda.</div>'}` : ''}
      </div>`;
    }).join('') || '<div class="empty">Nenhum NPC criado.</div>'}</div>
  </div>`);
}

function formNPC(npc = null) {
  const n = npc || { nome: '', tipo: 'historia', descricao: '', combate: { ca: 12, pvMax: 10, pvAtual: 10, iniciativaBonus: 0, acoes: '' }, drops: [], loja: [] };
  const body = `<div class="grid2">
    <div class="field"><label>Nome</label><input id="n-nome" value="${esc(n.nome)}"></div>
    <div class="field"><label>Tipo</label><select id="n-tipo">${['historia','combate','vendedor'].map(t => `<option value="${t}" ${t === n.tipo ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
  </div>
  <div class="field"><label>Descrição</label><textarea id="n-desc">${esc(n.descricao || '')}</textarea></div>
  <div class="sep"></div><h4>Combate</h4><div class="grid4">
    <div><label>CA</label><input id="n-ca" type="number" value="${esc(n.combate?.ca ?? '')}"></div>
    <div><label>PV máx.</label><input id="n-pv" type="number" value="${esc(n.combate?.pvMax ?? '')}"></div>
    <div><label>Inic. bônus</label><input id="n-ini" type="number" value="${esc(n.combate?.iniciativaBonus ?? 0)}"></div>
    <div><label>Ações</label><input id="n-acoes" value="${esc(n.combate?.acoes || '')}"></div>
  </div>
  <div class="sep"></div><h4>Drops (um por linha: nome | qtd | chance% | moeda? | descrição?)</h4>
    <textarea id="n-drops">${(n.drops || []).map(d => [d.nome, d.qtd, d.chance ?? 100, d.moeda || '', d.descricao || ''].join(' | ')).join('\n')}</textarea>
  <div class="sep"></div><h4>Loja (um item por linha: nome | preço | moeda | estoque)</h4>
    <textarea id="n-loja">${(n.loja || []).map(l => [l.nome, l.preco, l.moeda || 'po', l.estoque ?? ''].join(' | ')).join('\n')}</textarea>`;
  return modal(npc ? 'Editar NPC' : 'Novo NPC', body, [
    { label: 'Cancelar', value: null },
    { label: 'Salvar', classe: 'primary', pegar: w => {
      const pv = w.querySelector('#n-pv').value === '' ? 0 : Number(w.querySelector('#n-pv').value);
      const drops = w.querySelector('#n-drops').value.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
        const [nome, qtd = '1', chance = '100', moeda = '', descricao = ''] = l.split('|').map(x => x.trim());
        return { id: uid(), nome, qtd, chance: Number(chance) || 100, moeda, peso: 0, descricao };
      });
      const loja = w.querySelector('#n-loja').value.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
        const [nome, preco = '0', moeda = 'po', estoque = ''] = l.split('|').map(x => x.trim());
        return { id: uid(), nome, preco: Number(preco) || 0, moeda, estoque: estoque === '' ? null : Number(estoque), peso: 0, descricao: '' };
      });
      return {
        ...(npc || {}), id: npc?.id || 'npc-' + uid(),
        nome: w.querySelector('#n-nome').value.trim() || 'Sem nome',
        tipo: w.querySelector('#n-tipo').value,
        descricao: w.querySelector('#n-desc').value.trim(),
        combate: { ca: Number(w.querySelector('#n-ca').value) || 0, pvMax: pv, pvAtual: npc?.combate?.pvAtual ?? pv, iniciativaBonus: Number(w.querySelector('#n-ini').value) || 0, acoes: w.querySelector('#n-acoes').value.trim() },
        drops, loja
      };
    } }
  ]);
}

async function escolherJogador(app, titulo) {
  const players = app.campData?.players || [];
  if (!players.length) { toast('Nenhum jogador na mesa.', 'err'); return null; }
  const res = await modal(titulo, `<label>Escolha o jogador</label><select id="j-id">${players.map(c => `<option value="${esc(c.id)}">${esc(c.name)} · PO ${c.coins?.po || 0}</option>`).join('')}</select>`, [
    { label: 'Cancelar', value: null }, { label: 'Confirmar', classe: 'primary', pegar: w => w.querySelector('#j-id').value }
  ]);
  return res;
}

function bindNPCs(el, app) {
  const getIdade = () => app.campData?.npcs || [];
  el.querySelector('#novo-npc').onclick = async () => {
    const n = await formNPC();
    if (n) { await app.backend.setNPC(app.campId, n); toast('NPC criado.'); }
  };
  el.querySelectorAll('[data-editnpc]').forEach(b => b.onclick = async () => {
    const n = getIdade().find(x => x.id === b.dataset.editnpc);
    const edit = await formNPC(n);
    if (edit) { await app.backend.setNPC(app.campId, edit); toast('NPC atualizado.'); }
  });
  el.querySelectorAll('[data-delnpc]').forEach(b => b.onclick = async () => {
    if (!await confirmar('Excluir este NPC?')) return;
    await app.backend.removeNPC(app.campId, b.dataset.delnpc);
  });
  el.querySelectorAll('[data-dano-npc],[data-cura-npc]').forEach(b => b.onclick = async () => {
    const [id, v] = b.dataset.danoNpc ? b.dataset.danoNpc.split(':') : b.dataset.curaNpc.split(':');
    const n = getIdade().find(x => x.id === id);
    const delta = b.dataset.danoNpc ? -Number(v) : Number(v);
    n.combate = { ...(n.combate || {}), pvAtual: Math.max(0, Math.min(Number(n.combate?.pvMax) || 0, (Number(n.combate?.pvAtual ?? n.combate?.pvMax) || 0) + delta)) };
    await app.backend.setNPC(app.campId, n);
  });
  el.querySelectorAll('[data-ini-npc]').forEach(b => b.onclick = async () => {
    const n = getIdade().find(x => x.id === b.dataset.iniNpc);
    const r = rollExpr('1d20');
    toast(`${n.nome}: ${r.total} ${r.detalhe} (bônus ${fmt(Number(n.combate?.iniciativaBonus) || 0)})`);
  });
  el.querySelectorAll('[data-rolar-drop]').forEach(b => b.onclick = async () => {
    const n = getIdade().find(x => x.id === b.dataset.rolarDrop);
    const sorteados = (n.drops || []).map(d => rollDrop(d)).filter(Boolean);
    if (!sorteados.length) return toast('Nenhum drop foi sorteado desta vez.');
    const cid = await escolherJogador(app, 'Entregar drops');
    if (!cid) return;
    for (const d of sorteados) await app.backend.deliverItem(app.campId, cid, { ...d, categoria: 'Drop', nome: d.nome });
    toast('Drop entregue: ' + sorteados.map(d => d.nome + ' ×' + d.qtd).join(', '));
  });
  el.querySelectorAll('[data-vender]').forEach(b => b.onclick = async () => {
    const [nid, idx] = b.dataset.vender.split(':');
    const n = getIdade().find(x => x.id === nid), item = n.loja[Number(idx)];
    const cid = await escolherJogador(app, 'Vender ' + item.nome);
    if (!cid) return;
    const precoExtra = await modal('Vender ' + item.nome, `<p>Preço de tabela: <b>${item.preco} ${esc(item.moeda || 'po')}</b></p>
      <div class="field"><label>Cobrar preço (0 = gratuito)</label><input id="v-preco" type="number" value="${item.preco}"></div>
      <div class="field"><label>Moeda</label><select id="v-moeda">${['pc','pp','pe','po','pl'].map(m => `<option ${m === (item.moeda || 'po') ? 'selected' : ''}>${m}</option>`).join('')}</select></div>`, [
      { label: 'Cancelar', value: null },
      { label: 'Cobrar e entregar', classe: 'primary', pegar: w => ({ preco: Number(w.querySelector('#v-preco').value) || 0, moeda: w.querySelector('#v-moeda').value }) }
    ]);
    if (!precoExtra) return;
    const res = await app.backend.deliverItem(app.campId, cid, { ...item, categoria: 'Loja' }, precoExtra.preco, precoExtra.moeda);
    if (!res.ok) return toast(res.motivo || 'Não foi possível vender.', 'err');
    if (item.estoque != null) { item.estoque = Math.max(0, item.estoque - 1); await app.backend.setNPC(app.campId, n); }
    const troco = res.troco ? Object.entries(res.troco).filter(([, v]) => v).map(([k, v]) => `${v}${k}`).join(' ') : '';
    toast('Venda concluída!' + (troco ? ' Troco: ' + troco : ''));
  });
}

/* ------------------ HISTÓRIA ------------------ */
function abaHistoria(app) {
  const texto = doc(app, 'notas').texto || '';
  return box(`<h3>📖 Anotações Privadas do Mestre</h3>
    <p class="small muted">Salvamento automático. Os jogadores não veem estas notas.</p>
    <textarea id="hist-texto" style="min-height:380px" placeholder="História, segredos, NPCs, ganchos…">${esc(texto)}</textarea>
    <div class="row" style="margin-top:8px"><button class="btn sm" id="hist-preview">Pré-visualizar</button><button class="btn sm" id="hist-baixar">Baixar .md</button></div>
    <div id="hist-view" class="markdown small"></div>
  </div>`);
}

function bindHistoria(el, app) {
  let timer = null;
  const ta = el.querySelector('#hist-texto');
  ta.oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(() => salvarDoc(app, 'notas', { texto: ta.value }), 500);
  };
  el.querySelector('#hist-preview').onclick = () => { el.querySelector('#hist-view').innerHTML = md(ta.value); };
  el.querySelector('#hist-baixar').onclick = () => baixarJson(`${app.camp?.nome || 'campanha'}-notas.json`, { texto: ta.value });
}

/* ------------------ SESSÃO ------------------ */
function abaSessao(app) {
  const s = { titulo: '', data: hoje(), objetivo: '', blocos: [], pendencias: [], recompensas: '', proxima: '', ...doc(app, 'sessao') };
  return box(`<h3>🗓 Planejamento de Sessão</h3>
    <div class="grid2"><div class="field"><label>Título</label><input id="s-titulo" value="${esc(s.titulo)}"></div>
      <div class="field"><label>Data</label><input id="s-data" value="${esc(s.data)}"></div></div>
    <div class="field"><label>Objetivo</label><textarea id="s-objetivo">${esc(s.objetivo)}</textarea></div>
    <div class="sep"></div><h4>Roteiro (blocos)</h4>
    <div class="lista" id="s-blocos">${(s.blocos || []).map((b, i) => `<div class="item-row" style="align-items:flex-start">
      <div class="grow"><div class="tit">${esc(b.nome || b.tipo)} <span class="chip">${esc(b.tipo)}</span> ${b.feito ? '✅' : ''}</div>
        <div class="small muted" style="white-space:pre-wrap">${esc(b.texto || '')}</div></div>
      <div style="display:flex;flex-direction:column;gap:3px">
        <button class="icon-btn" data-bup="${i}" title="Subir">↑</button><button class="icon-btn" data-bdown="${i}" title="Descer">↓</button>
        <button class="icon-btn" data-bfeito="${i}" title="Concluir">${b.feito ? '↩' : '✓'}</button>
        <button class="icon-btn" data-bedit="${i}" title="Editar">✎</button><button class="icon-btn" data-bdel="${i}" title="Remover">✕</button>
      </div></div>`).join('') || '<div class="small muted">Nenhum bloco.</div>'}</div>
    <button class="btn sm primary" id="s-addbloco" style="margin-top:8px">+ Bloco</button>
    <div class="sep"></div><h4>Pendências</h4>
    <div class="lista" id="s-pend">${(s.pendencias || []).map((p, i) => `<div class="item-row"><span class="grow ${p.feito ? 'muted' : ''}">${p.feito ? '✅ ' : '☐ '}${esc(p.texto)}</span>
      <button class="icon-btn" data-pfeito="${i}">${p.feito ? '↩' : '✓'}</button><button class="icon-btn" data-pdel="${i}">✕</button></div>`).join('') || '<div class="small muted">Nenhuma.</div>'}</div>
    <button class="btn sm" id="s-addpend" style="margin-top:8px">+ Pendência</button>
    <div class="sep"></div><div class="field"><label>Recompensas</label><textarea id="s-recomp">${esc(s.recompensas || '')}</textarea></div>
    <div class="field"><label>Gancho para a próxima sessão</label><textarea id="s-prox">${esc(s.proxima || '')}</textarea></div>
    <p class="small muted">Salvamento automático ao sair do campo.</p>
  </div>`);
}

function bindSessao(el, app) {
  const ler = () => ({ ...doc(app, 'sessao'), titulo: el.querySelector('#s-titulo').value, data: el.querySelector('#s-data').value,
    objetivo: el.querySelector('#s-objetivo').value, recompensas: el.querySelector('#s-recomp').value, proxima: el.querySelector('#s-prox').value });
  const salvar = () => salvarDoc(app, 'sessao', ler());
  el.querySelectorAll('#s-titulo,#s-data,#s-objetivo,#s-recomp,#s-prox').forEach(i => i.onchange = salvar);
  el.querySelector('#s-addbloco').onclick = async () => {
    const r = await modal('Novo bloco de roteiro', `<div class="grid2"><div class="field"><label>Tipo</label><select id="b-tipo">${['Cena','Combate','Interação','Mistério','Transição','Revelação'].map(t => `<option>${t}</option>`).join('')}</select></div>
      <div class="field"><label>Nome</label><input id="b-nome"></div></div><div class="field"><label>Texto</label><textarea id="b-texto"></textarea></div>`, [
      { label: 'Cancelar', value: null }, { label: 'Adicionar', classe: 'primary', pegar: w => ({ id: uid(), tipo: w.querySelector('#b-tipo').value, nome: w.querySelector('#b-nome').value.trim(), texto: w.querySelector('#b-texto').value.trim(), feito: false }) }
    ]);
    if (!r) return;
    const s = ler(); s.blocos = [...(s.blocos || []), r]; await salvarDoc(app, 'sessao', s);
  };
  el.querySelectorAll('[data-bup],[data-bdown],[data-bfeito],[data-bedit],[data-bdel]').forEach(b => b.onclick = async () => {
    const s = ler(), bs = [...(s.blocos || [])];
    const i = Number(b.dataset.bup ?? b.dataset.bdown ?? b.dataset.bfeito ?? b.dataset.bedit ?? b.dataset.bdel);
    if (b.dataset.bup && i > 0) [bs[i-1], bs[i]] = [bs[i], bs[i-1]];
    if (b.dataset.bdown && i < bs.length - 1) [bs[i+1], bs[i]] = [bs[i], bs[i+1]];
    if (b.dataset.bfeito) bs[i].feito = !bs[i].feito;
    if (b.dataset.bdel) bs.splice(i, 1);
    if (b.dataset.bedit) {
      const r = await modal('Editar bloco', `<div class="field"><label>Nome</label><input id="b-nome" value="${esc(bs[i].nome)}"></div>
        <div class="field"><label>Texto</label><textarea id="b-texto">${esc(bs[i].texto || '')}</textarea></div>`, [
        { label: 'Cancelar', value: null }, { label: 'Salvar', classe: 'primary', pegar: w => ({ nome: w.querySelector('#b-nome').value.trim(), texto: w.querySelector('#b-texto').value.trim() }) }
      ]);
      if (r) Object.assign(bs[i], r);
    }
    s.blocos = bs; await salvarDoc(app, 'sessao', s);
  });
  el.querySelector('#s-addpend').onclick = async () => {
    const t = await promptTexto('Nova pendência', 'O que precisa ser resolvido?');
    if (!t) return;
    const s = ler(); s.pendencias = [...(s.pendencias || []), { id: uid(), texto: t, feito: false }];
    await salvarDoc(app, 'sessao', s);
  };
  el.querySelectorAll('[data-pfeito],[data-pdel]').forEach(b => b.onclick = async () => {
    const s = ler(), ps = [...(s.pendencias || [])], i = Number(b.dataset.pfeito ?? b.dataset.pdel);
    if (b.dataset.pfeito) ps[i].feito = !ps[i].feito; else ps.splice(i, 1);
    s.pendencias = ps; await salvarDoc(app, 'sessao', s);
  });
}

/* ------------------ ITENS ------------------ */
const CATS = ['Todos', 'Armas', 'Armaduras', 'Equipamentos', 'Poções', 'Itens Mágicos', 'Kits e Instrumentos', 'Pacotes de Aventureiro'];

function abaItens(app) {
  const mestres = doc(app, 'itens').itens || [];
  return box(`<h3>🎒 Itens do Mestre</h3><button class="btn primary" id="novo-item">+ Criar item</button>
    <div class="lista" style="margin-top:10px">${mestres.map(i => `<div class="item-row">
      <div class="grow"><div class="tit">${esc(i.nome)}</div><div class="small muted">${esc(i.categoria || '')} · ${esc(i.custo || '')} · ${i.peso || 0} kg ${i.efeito ? '· ' + esc(i.efeito) : ''}</div></div>
      <button class="btn sm" data-editaritem="${esc(i.id)}">Editar</button>
      <button class="btn sm primary" data-entregar="${esc(i.id)}">Entregar</button>
      <button class="btn sm" data-venderitem="${esc(i.id)}">Vender</button>
      <button class="icon-btn" data-delitem="${esc(i.id)}">✕</button></div>`).join('') || '<div class="empty small">Nenhum item do Mestre.</div>'}</div>
  </div>`) + box(`<h3>Catálogo: Itens comuns</h3>
    <input id="cat-busca" placeholder="Buscar no catálogo…">
    <div class="pill-tabs" id="cat-filtros" style="margin-top:8px">${CATS.map((c, i) => `<button class="${i === 0 ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <div class="lista" id="cat-lista"></div>
  </div>`);
}

function formItemDM(item = null) {
  const i = item || { nome: '', categoria: 'Itens Mágicos', qtd: 1, peso: 0, custo: '', efeito: '' };
  return modal(item ? 'Editar item' : 'Criar item', `<div class="grid2">
    <div class="field"><label>Nome</label><input id="it-nome" value="${esc(i.nome)}"></div>
    <div class="field"><label>Categoria</label><input id="it-cat" value="${esc(i.categoria)}"></div>
    <div class="field"><label>Quantidade</label><input id="it-qtd" type="number" value="${esc(i.qtd)}"></div>
    <div class="field"><label>Peso</label><input id="it-peso" type="number" step="0.1" value="${esc(i.peso)}"></div>
    <div class="field"><label>Custo / Rareza</label><input id="it-custo" value="${esc(i.custo)}"></div>
    </div><div class="field"><label>Efeito</label><textarea id="it-efeito">${esc(i.efeito || '')}</textarea></div>`, [
    { label: 'Cancelar', value: null }, { label: 'Salvar', classe: 'primary', pegar: w => ({
      ...(item || {}), id: item?.id || 'di-' + uid(),
      nome: w.querySelector('#it-nome').value.trim(), categoria: w.querySelector('#it-cat').value.trim(),
      qtd: Number(w.querySelector('#it-qtd').value) || 1, peso: Number(w.querySelector('#it-peso').value) || 0,
      custo: w.querySelector('#it-custo').value.trim(), efeito: w.querySelector('#it-efeito').value.trim()
    }) }
  ]);
}

function bindItens(el, app) {
  const mestres = () => doc(app, 'itens').itens || [];
  const salvarMestres = (list) => salvarDoc(app, 'itens', { itens: list });
  el.querySelector('#novo-item').onclick = async () => {
    const i = await formItemDM();
    if (i?.nome) { await salvarMestres([...mestres(), i]); toast('Item criado.'); }
  };
  el.querySelectorAll('[data-editaritem]').forEach(b => b.onclick = async () => {
    const idx = mestres().findIndex(x => x.id === b.dataset.editaritem);
    const r = await formItemDM(mestres()[idx]);
    if (r?.nome) { const l = [...mestres()]; l[idx] = r; await salvarMestres(l); }
  });
  el.querySelectorAll('[data-delitem]').forEach(b => b.onclick = async () => {
    if (!await confirmar('Remover item?')) return;
    await salvarMestres(mestres().filter(x => x.id !== b.dataset.delitem));
  });
  const entregar = async (item, cobrar) => {
    const cid = await escolherJogador(app, (cobrar ? 'Vender' : 'Entregar') + ' ' + item.nome);
    if (!cid) return;
    let preco = 0, moeda = 'po';
    if (cobrar) {
      const r = await modal('Preço', `<div class="grid2"><div class="field"><label>Preço</label><input id="p-val" type="number" value="${esc(String(item.preco ?? '').replace(/[^0-9.]/g, '') || 0)}"></div>
        <div class="field"><label>Moeda</label><select id="p-moeda">${['pc','pp','pe','po','pl'].map(m => `<option ${m === (item.moeda || 'po') ? 'selected' : ''}>${m}</option>`).join('')}</select></div></div>`, [
        { label: 'Cancelar', value: null }, { label: 'Cobrar', classe: 'primary', pegar: w => ({ preco: Number(w.querySelector('#p-val').value) || 0, moeda: w.querySelector('#p-moeda').value }) }
      ]);
      if (!r) return;
      preco = r.preco; moeda = r.moeda;
    }
    const res = await app.backend.deliverItem(app.campId, cid, item, preco, moeda);
    if (!res.ok) return toast(res.motivo || 'Falha na entrega.', 'err');
    const troco = res.troco ? Object.entries(res.troco).filter(([, v]) => v).map(([k, v]) => `${v}${k}`).join(' ') : '';
    toast((cobrar ? 'Vendido' : 'Entregue') + '!' + (troco ? ' Troco: ' + troco : ''));
  };
  el.querySelectorAll('[data-entregar]').forEach(b => b.onclick = () => entregar(mestres().find(x => x.id === b.dataset.entregar), false));
  el.querySelectorAll('[data-venderitem]').forEach(b => b.onclick = () => entregar(mestres().find(x => x.id === b.dataset.venderitem), true));
  let cat = 'Todos';
  const drawCatalogo = () => {
    const q = (el.querySelector('#cat-busca').value || '').toLowerCase();
    const lista = app.catalogo.filter(i => (cat === 'Todos' || i.categoria === cat) && (i.nome || '').toLowerCase().includes(q));
    el.querySelector('#cat-lista').innerHTML = lista.map((i, idx) => `<div class="item-row">
      <div class="grow"><div class="tit">${esc(i.nome)}</div><div class="small muted">${esc(i.categoria || '')} · ${i.preco ?? '—'} ${esc(i.moeda || 'po')} · ${i.peso || 0} kg ${i.descricao ? '· ' + esc(i.descricao) : ''}</div></div>
      <button class="btn sm" data-catadd="${esc(i.id)}">+ Mestre</button>
      <button class="btn sm primary" data-catent="${esc(i.id)}">Entregar</button></div>`).join('') || '<div class="empty small">Nenhum item.</div>';
    el.querySelectorAll('[data-catadd]').forEach(b => b.onclick = async () => {
      const i = app.catalogo.find(x => x.id === b.dataset.catadd);
      await salvarMestres([...mestres(), { id: 'di-' + uid(), nome: i.nome, categoria: i.categoria, qtd: 1, peso: i.peso || 0, custo: (i.preco || 0) + ' ' + (i.moeda || 'po'), efeito: i.descricao || '' }]);
      toast('Adicionado aos Itens do Mestre.');
    });
    el.querySelectorAll('[data-catent]').forEach(b => b.onclick = () => entregar(app.catalogo.find(x => x.id === b.dataset.catent), false));
  };
  el.querySelectorAll('#cat-filtros [data-cat]').forEach(b => b.onclick = () => {
    cat = b.dataset.cat;
    el.querySelectorAll('#cat-filtros button').forEach(x => x.classList.toggle('on', x === b));
    drawCatalogo();
  });
  el.querySelector('#cat-busca').oninput = drawCatalogo;
  drawCatalogo();
}

/* ------------------ MAPAS ------------------ */
function abaMapas(app) {
  const maps = app.campData?.maps || [];
  return box(`<h3>🗺 Mapas</h3><button class="btn primary" id="novo-mapa">+ Adicionar mapa</button>
    <div class="lista" style="margin-top:10px">${maps.map(m => `<div class="card" style="background:var(--card2);margin:0">
      <div class="item-row" style="border:0;padding:0"><div class="grow"><b>${esc(m.nome)}</b> <span class="chip ${m.compartilhado ? 'green' : ''}">${m.compartilhado ? 'Compartilhado' : 'Escondido'}</span></div>
        <button class="btn sm" data-share="${esc(m.id)}">${m.compartilhado ? 'Esconder' : 'Compartilhar'}</button>
        <button class="icon-btn" data-delmap="${esc(m.id)}">✕</button></div>
      <div style="position:relative;margin-top:8px" data-mapa="${esc(m.id)}">
        <img src="${esc(m.url)}" alt="${esc(m.nome)}" style="width:100%;border-radius:8px;cursor:crosshair">
        ${(m.pins || []).map(p => `<span style="position:absolute;left:${p.x}%;top:${p.y}%;transform:translate(-50%,-50%);font-size:20px" title="${esc(p.nome)}">📍</span>`).join('')}
      </div>
      <div class="small muted" style="margin-top:6px">Clique no mapa para colocar um pino · ${(m.pins || []).map(p => esc(p.nome)).join(', ')}</div>
    </div>`).join('') || '<div class="empty">Nenhum mapa.</div>'}</div>
  </div>`);
}

function bindMapas(el, app) {
  const maps = () => app.campData?.maps || [];
  const salvar = (list) => app.backend.setMaps(app.campId, list);
  el.querySelector('#novo-mapa').onclick = async () => {
    const body = `<div class="field"><label>Nome</label><input id="mp-nome"></div>
      <div class="field"><label>Link da imagem (URL)</label><input id="mp-url" placeholder="https://…"></div>
      <div class="field"><label>Ou arquivo de imagem</label><input id="mp-file" type="file" accept="image/*"></div>
      <label class="small"><input type="checkbox" id="mp-share" style="width:auto" checked> Compartilhar com jogadores</label>`;
    const r = await modal('Adicionar mapa', body, [
      { label: 'Cancelar', value: null },
      { label: 'Adicionar', classe: 'primary', pegar: async w => ({ nome: w.querySelector('#mp-nome').value.trim(), url: w.querySelector('#mp-url').value.trim(), file: w.querySelector('#mp-file').files[0], compartilhado: w.querySelector('#mp-share').checked }) }
    ]);
    if (!r || !r.nome) return;
    let url = r.url;
    if (r.file) {
      if (r.file.size > 2 * 1024 * 1024) return toast('Imagem muito grande (máx. 2 MB).', 'err');
      url = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(r.file); });
    }
    if (!url) return toast('Informe um link ou arquivo.', 'err');
    await salvar([...maps(), { id: 'map-' + uid(), nome: r.nome, url, compartilhado: r.compartilhado, pins: [], criadoEm: Date.now() }]);
    toast('Mapa adicionado.');
  };
  el.querySelectorAll('[data-share]').forEach(b => b.onclick = () => salvar(maps().map(m => m.id === b.dataset.share ? { ...m, compartilhado: !m.compartilhado } : m)));
  el.querySelectorAll('[data-delmap]').forEach(b => b.onclick = async () => {
    if (!await confirmar('Remover mapa?')) return;
    await salvar(maps().filter(m => m.id !== b.dataset.delmap));
  });
  el.querySelectorAll('[data-mapa]').forEach(box => box.onclick = async (e) => {
    if (e.target.tagName !== 'IMG') return;
    const id = box.dataset.mapa;
    const rect = e.target.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100), y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    const nome = await promptTexto('Novo pino', 'Nome do local / marcador:');
    if (!nome) return;
    await salvar(maps().map(m => m.id === id ? { ...m, pins: [...(m.pins || []), { id: uid(), nome, x, y }] } : m));
  });
}

/* ------------------ MÚSICA ------------------ */
function abaMusica(app) {
  const tracks = app.campData?.music || [];
  const cats = ['Todos', ...new Set(tracks.map(t => t.categoria || 'Geral'))];
  return box(`<h3>🎵 Música da Mesa</h3><button class="btn primary" id="nova-faixa">+ Adicionar faixa</button>
    <div class="pill-tabs" id="mus-cats" style="margin-top:8px">${cats.map((c, i) => `<button class="${i === 0 ? 'on' : ''}" data-mc="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <div class="lista" id="mus-lista"></div>
  </div>`);
}

function bindMusica(el, app) {
  let cat = 'Todos';
  const draw = () => {
    const tracks = app.campData?.music || [];
    const lista = tracks.filter(t => cat === 'Todos' || (t.categoria || 'Geral') === cat);
    el.querySelector('#mus-lista').innerHTML = lista.map(t => `<div class="item-row">
      <div class="grow"><div class="tit">${esc(t.titulo)}</div><div class="small muted">${esc(t.categoria || 'Geral')}</div></div>
      <button class="btn sm primary" data-tocar="${esc(t.id)}">▶ Tocar</button>
      <button class="icon-btn" data-delmus="${esc(t.id)}">✕</button></div>`).join('') || '<div class="empty small">Nenhuma faixa.</div>';
    el.querySelectorAll('[data-tocar]').forEach(b => b.onclick = () => {
      const t = tracks.find(x => x.id === b.dataset.tocar);
      app.backend.setCampaign(app.campId, { musicaAtiva: t.id });
      pintarPlayer(app);
      toast('Tocando: ' + t.titulo);
    });
    el.querySelectorAll('[data-delmus]').forEach(b => b.onclick = async () => {
      const prox = (app.campData?.music || []).filter(t => t.id !== b.dataset.delmus);
      await app.backend.setMusic(app.campId, prox);
      if (app.camp?.musicaAtiva === b.dataset.delmus) await app.backend.setCampaign(app.campId, { musicaAtiva: '' });
    });
  };
  el.querySelectorAll('#mus-cats [data-mc]').forEach(b => b.onclick = () => {
    cat = b.dataset.mc;
    el.querySelectorAll('#mus-cats button').forEach(x => x.classList.toggle('on', x === b));
    draw();
  });
  el.querySelector('#nova-faixa').onclick = async () => {
    const r = await modal('Adicionar faixa', `<div class="field"><label>Título</label><input id="mu-t"></div>
      <div class="field"><label>Categoria</label><input id="mu-c" placeholder="Exploração, Combate, Cidade…"></div>
      <div class="field"><label>URL do áudio (mp3/ogg)</label><input id="mu-u" placeholder="https://…"></div>`, [
      { label: 'Cancelar', value: null }, { label: 'Adicionar', classe: 'primary', pegar: w => ({ id: 'm-' + uid(), titulo: w.querySelector('#mu-t').value.trim(), categoria: w.querySelector('#mu-c').value.trim() || 'Geral', url: w.querySelector('#mu-u').value.trim() }) }
    ]);
    if (r?.titulo && r.url) { await app.backend.setMusic(app.campId, [...(app.campData?.music || []), r]); toast('Faixa adicionada.'); }
  };
  draw();
}

function pintarPlayer(app) {
  let bar = document.getElementById('player-musica');
  const ativa = (app.campData?.music || []).find(t => t.id === app.camp?.musicaAtiva);
  if (!ativa) { if (bar) bar.remove(); return; }
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'player-musica';
    bar.className = 'player-musica';
    document.body.appendChild(bar);
  }
  bar.innerHTML = `<div style="display:flex;align-items:center;gap:10px;flex:1;min-width:0">
      <span>🎵</span><div style="min-width:0"><div class="small muted">Tocando agora</div><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block">${esc(ativa.titulo)}</b></div>
    </div>
    <audio controls autoplay src="${esc(ativa.url)}" style="max-width:60%"></audio>
    <button class="icon-btn" id="parar-musica" title="Parar">✕</button>`;
  bar.querySelector('#parar-musica').onclick = () => app.backend.setCampaign(app.campId, { musicaAtiva: '' });
}
