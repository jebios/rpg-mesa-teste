import {
  ABILITIES, ABILITY_LABELS, ABILITY_SHORT, ALIGNMENTS, SKILLS,
  BASE_SPECIES, EXTRA_SPECIES, BASE_CLASSES, BASE_SUBCLASSES,
  POINT_BUY_TOTAL, POINT_BUY_MIN, POINT_BUY_MAX, POINT_BUY_COST,
  pointBuyCost, pointBuySpent, pointBuyRemaining, pointBuyBaseFromAbilities,
  buildCharacter, derive, speciesSpellsFor, speciesCast, itemBonus,
  addDamage, addHealing, addTempHp, newBattle, shortRest, longRest, uid, fmt, mod, clamp
} from '../core/rules.js';
import { esc, toast, modal, confirmar, promptTexto, hoje, sinal } from '../ui/util.js';

function box(html) { return `<div class="card">${html}</div>`; }
function alvo(container) { return document.querySelector('main') || document.getElementById('app'); }

export function renderAba(aba, app, salvarChar, ctx) {
  const c = app.char, d = app.d;
  const main = alvo();
  const sections = {
    combate: abaCombate, ficha: abaFicha, magias: abaMagias,
    tracos: abaTracos, talentos: abaTalentos, itens: abaItens,
    mapas: abaMapas, conta: abaConta
  };
  const fn = sections[aba] || abaCombate;
  main.insertAdjacentHTML('beforeend', '<div id="aba-conteudo"></div>');
  const el = main.querySelector('#aba-conteudo');
  el.innerHTML = fn(c, d, app);
  const bind = {
    combate: bindCombate, ficha: bindFicha, magias: bindMagias,
    tracos: null, talentos: bindTalentos, itens: bindItens,
    mapas: null, conta: bindConta
  }[aba];
  if (bind) bind(el, c, d, app, salvarChar, ctx);
}

/* ------------------ COMBATE ------------------ */
function abaCombate(c, d, app) {
  const ordem = app.campData?.combat?.ordem || [];
  const hp = c.state.hp || { current: 0, max: d.pvMax, temp: 0 };
  const pct = Math.max(0, Math.min(100, (hp.current / Math.max(1, hp.max)) * 100));
  const hits = c.state.dealt?.hits || [];
  const total = hits.reduce((s, h) => s + (Number(h.valor) || 0), 0);
  const conds = ['Agravado', 'Atordoado', 'Cego', 'Caído', 'Encantado', 'Envenenado', 'Invisível', 'Paralisado', 'Surpreendido', 'Amedrontado'];
  return box(`<h3>⚔ Iniciativa</h3>
    ${ordem.length ? `<div class="lista">${ordem.map((o, i) => `<div class="item-row" style="${o.ref === 'pc:' + c.id ? 'border-color:var(--gold)' : ''}">
      <span class="chip ${o.tipo === 'pc' ? 'blue' : 'red'}">${o.iniciativa}</span>
      <span class="grow">${esc(o.nome)}</span>${o.ref === 'pc:' + c.id ? '<span class="chip gold">Você</span>' : ''}
      </div>`).join('')}</div>` : '<div class="muted small">Nenhum combate ativo na mesa.</div>'}
  </div>`) + box(`<h3>❤ Pontos de Vida</h3>
    <div class="row" style="align-items:baseline"><div style="font-size:34px;font-weight:800;color:#ff9b9b">${hp.current}</div>
      <span class="muted">/ ${hp.max}</span>${hp.temp ? `<span class="chip blue">+${hp.temp} temp</span>` : ''}</div>
    <div class="hp-bar"><i style="width:${pct}%"></i></div>
    <div class="row" style="margin-top:10px">
      <button class="btn danger sm" data-hp="dano:1">−1</button>
      <button class="btn danger sm" data-hp="dano:5">−5</button>
      <button class="btn sm" data-hp="cura:1">+1</button>
      <button class="btn sm" data-hp="cura:5">+5</button>
      <button class="btn sm" data-hp="temp">+T</button>
      <button class="btn sm" data-hp="custom">Outro</button>
    </div>
    <div class="sep"></div>
    <h4>Condições</h4><div class="row">${conds.map(x => `<button class="chip ${(c.state.conditions || []).includes(x) ? 'red' : ''}" data-cond="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <div class="sep"></div>
    <div class="row"><button class="btn sm" data-descanso="curto">Descanso Curto</button><button class="btn sm primary" data-descanso="longo">Descanso Longo</button></div>
  </div>`) + box(`<h3>💥 Dano Causado</h3>
    <div class="row"><input type="number" min="0" id="dano-causado" placeholder="Valor"><button class="btn primary" id="registrar-hit">Registrar</button></div>
    <p class="small muted">Nesta batalha: <b>${total}</b> · Última batalha: <b>${c.state.dealt?.last || 0}</b></p>
    <button class="btn sm" id="nova-batalha">Nova batalha</button>
  </div>`);
}

function bindCombate(el, c, d, app, salvarChar) {
  el.querySelectorAll('[data-hp]').forEach(b => b.onclick = async () => {
    const act = b.dataset.hp;
    if (act === 'temp') {
      const n = Number(await promptTexto('PV Temporários', 'Quantos PV temporários?', '5'));
      if (n > 0) { c.state = addTempHp(c.state, n); await salvarChar(); }
      return;
    }
    if (act === 'custom') {
      const v = await promptTexto('Ajustar PV', 'Digite valor (negativo = dano, positivo = cura):', '');
      const n = Number(v);
      if (!Number.isFinite(n) || !n) return;
      c.state = n < 0 ? addDamage(c.state, -n) : addHealing(c.state, n);
      await salvarChar(); return;
    }
    const [tipo, n] = act.split(':');
    c.state = tipo === 'dano' ? addDamage(c.state, Number(n)) : addHealing(c.state, Number(n));
    await salvarChar();
  });
  el.querySelectorAll('[data-cond]').forEach(b => b.onclick = async () => {
    const x = b.dataset.cond, list = new Set(c.state.conditions || []);
    if (list.has(x)) list.delete(x); else list.add(x);
    c.state.conditions = [...list]; await salvarChar();
  });
  el.querySelectorAll('[data-descanso]').forEach(b => b.onclick = async () => {
    c.state = b.dataset.descanso === 'longo' ? longRest(c.state) : shortRest(c.state);
    await salvarChar(); toast(b.dataset.descanso === 'longo' ? 'Descanso longo concluído.' : 'Descanso curto concluído.');
  });
  el.querySelector('#registrar-hit').onclick = async () => {
    const v = Number(el.querySelector('#dano-causado').value);
    if (!v || v <= 0) return toast('Informe um valor válido.', 'err');
    c.state = { ...c.state, dealt: { hits: [...(c.state.dealt?.hits || []), { valor: v, em: Date.now() }], last: c.state.dealt?.last || 0 } };
    await salvarChar(); toast('Dano registrado.');
  };
  el.querySelector('#nova-batalha').onclick = async () => { c.state = newBattle(c.state); await salvarChar(); toast('Batalha encerrada.'); };
}

/* ------------------ FICHA ------------------ */
function abaFicha(c, d, app) {
  const saves = c.build.saveProfs || [];
  return box(`<h3>📜 Atributos e Salvaguardas</h3>
    <div class="grid3">${ABILITIES.map(a => `<div class="stat-box">
      <div class="k">${ABILITY_SHORT[a]}</div>
      <div class="v">${c.build.abilities[a]}</div>
      <div class="m">${sinal(d.mods[a])} ${saves.includes(a) ? '· <b style="color:var(--gold)">'+sinal(d.saves[a])+'</b>' : ''}</div>
    </div>`).join('')}</div>
    <div class="grid4" style="margin-top:12px">
      <div class="stat-box"><div class="k">CA</div><div class="v">${d.ca}</div></div>
      <div class="stat-box"><div class="k">INICIATIVA</div><div class="v">${sinal(d.initiative)}</div></div>
      <div class="stat-box"><div class="k">PERC. PASSIVA</div><div class="v">${d.passivePerception}</div></div>
      <div class="stat-box"><div class="k">CD MAGIA</div><div class="v">${d.spellDC}</div></div>
    </div>
    <p class="small muted" style="margin:10px 0 0">Bônus de proficiência +${d.prof} · Ataque mágico ${sinal(d.spellAttack)} · ${esc(ABILITY_LABELS[d.spellAtrId])}</p>
  </div>`) + box(`<h3>Perícias</h3><div class="grid2">${SKILLS.map(s => {
    const v = d.skills[s.id];
    return `<div class="item-row" style="padding:6px 8px"><span class="grow small">${v.prof ? '●' : '○'} ${esc(s.nome)} <span class="muted">(${ABILITY_SHORT[s.atr]})</span>${v.expertise ? ' ★' : ''}${v.item ? ` <span class="chip gold">✦+${v.item}</span>` : ''}</span><b>${sinal(v.total)}</b></div>`;
  }).join('')}</div></div>`) + box(`<h3>Detalhes</h3>
    <div class="field"><label>Altura</label><input id="f-altura" value="${esc(c.altura || '')}" placeholder="Ex.: 1,75 m"></div>
    <div class="field"><label>Alinhamento</label><select id="f-alinhamento">${ALIGNMENTS.map(a => `<option ${a === c.alinhamento ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></div>
    <div class="field"><label>PV máximo base (ajuste)</label><input id="f-pvmax" type="number" value="${esc(c.state.hp.max)}"></div>
    <div class="row"><button class="btn primary" id="salvar-detalhes">Salvar detalhes</button><button class="btn" id="editar-pc">Editar ficha</button><button class="btn" id="entrar-mesa-ficha">🔑 Entrar numa mesa</button></div>
  </div>`);
}

function bindFicha(el, c, d, app, salvarChar) {
  el.querySelector('#salvar-detalhes').onclick = async () => {
    c.altura = el.querySelector('#f-altura').value.trim();
    c.alinhamento = el.querySelector('#f-alinhamento').value;
    const pv = Number(el.querySelector('#f-pvmax').value) || d.pvMax;
    c.state.hp.max = pv;
    c.state.hp.current = Math.min(c.state.hp.current, pv);
    await salvarChar(); toast('Ficha atualizada.');
  };
  el.querySelector('#editar-pc').onclick = () => abrirNovoPersonagem(app, salvarChar, () => {}, c);
  el.querySelector('#entrar-mesa-ficha').onclick = () => abrirMesa(app, salvarChar);
}

/* ------------------ MAGIAS ------------------ */
function abaMagias(c, d, app) {
  const slots = c.state.spellSlots || {};
  const nivelTotal = d.totalLevel;
  const esp = speciesSpellsFor(c, app.comp);
  const cast = speciesCast(c, app.comp);
  const todas = (app.comp.spells || []);
  const porNivel = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => {
    const lista = todas.filter(s => Number(s.nivel) === n && (!s.classes?.length || s.classes.includes(c.build.classes[0]?.id) || esp.some(e => e.id === s.id)));
    if (!lista.length) return '';
    return `<h4>${n === 0 ? 'Truques' : n + 'º nível'}${n > 0 ? ` <span class="muted small">(espaços: ${slots[n] || 0})</span>` : ''}</h4>
      <div class="lista">${lista.map(s => `<div class="item-row">
        <div class="grow"><div class="tit">${esc(s.nome)}</div><div class="small muted">${esc(s.escola || '')} · ${esc(s.tempo || '')} · ${esc(s.alcance || '')}</div>
        <div class="small" style="margin-top:3px">${esc(s.descricao || '')}</div></div>
        ${n > 0 ? `<button class="btn sm" data-conjurar="${esc(s.id)}" data-nivel="${n}">Conjurar</button>` : ''}
      </div>`).join('')}</div>`;
  }).join('');
  return box(`<h3>✨ Conjuração</h3>
    <div class="grid3">
      <div class="stat-box"><div class="k">CD</div><div class="v">${cast.cd}</div></div>
      <div class="stat-box"><div class="k">ATAQUE</div><div class="v">${sinal(cast.ataque)}</div></div>
      <div class="stat-box"><div class="k">ATRIBUTO</div><div class="v">${ABILITY_SHORT[cast.atributo]}</div></div>
    </div>
    <h4>Espaços de magia</h4>
    <div class="row">${[1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => (d.slotsDefault[n] || 0) > 0 || slots[n] > 0).map(n =>
      `<div style="min-width:92px;flex:0 0 90px"><label>${n}º nível</label><input type="number" min="0" data-slot="${n}" value="${slots[n] ?? d.slotsDefault[n] ?? 0}"></div>`).join('') || '<div class="muted small">Esta classe não conjura magias por espaços.</div>'}</div>
  </div>`) + (esp.length ? box(`<h3>🌙 Magias da Espécie</h3><p class="small muted">Nível total ${nivelTotal} · CD ${cast.cd} · ataque ${sinal(cast.ataque)}</p>
    <div class="lista">${esp.map(s => `<div class="item-row"><div class="grow"><div class="tit">${esc(s.nome)} <span class="chip">${s.gratis ? 'Grátis' : 'Nível ' + s.desbloqueioNivel}</span></div>
      <div class="small muted">${esc(s.escola || '')} · ${esc(s.tempo || '')} · ${esc(s.descricao || '')}</div></div>
      ${s.gratis ? `<button class="btn sm ${c.state.speciesUses?.[s.id] ? '' : 'primary'}" data-gratis="${esc(s.id)}" ${c.state.speciesUses?.[s.id] ? 'disabled' : ''}>${c.state.speciesUses?.[s.id] ? 'Usada' : 'Usar conjuração grátis (1×/descanso longo)'}</button>` : ''}
    </div>`).join('')}</div></div>`) : '') + box(`<h3>Biblioteca de Magias</h3>${porNivel || '<div class="muted small">Nenhuma magia disponível.</div>'}</div>`);
}

function bindMagias(el, c, d, app, salvarChar) {
  el.querySelectorAll('[data-slot]').forEach(i => i.onchange = async () => {
    c.state.spellSlots = { ...(c.state.spellSlots || {}), [i.dataset.slot]: Math.max(0, Number(i.value) || 0) };
    await salvarChar();
  });
  el.querySelectorAll('[data-conjurar]').forEach(b => b.onclick = async () => {
    const n = Number(b.dataset.nivel);
    const atual = Number((c.state.spellSlots || {})[n] ?? (d.slotsDefault[n] || 0));
    if (atual <= 0) return toast('Sem espaços de magia disponíveis.', 'err');
    c.state.spellSlots = { ...(c.state.spellSlots || {}), [n]: atual - 1 };
    if (app.comp.spells.find(s => s.id === b.dataset.conjurar)?.concentracao) c.state.concentration = b.dataset.conjurar;
    await salvarChar(); toast('Magia conjurada.');
  });
  el.querySelectorAll('[data-gratis]').forEach(b => b.onclick = async () => {
    c.state.speciesUses = { ...(c.state.speciesUses || {}), [b.dataset.gratis]: true };
    await salvarChar(); toast('Conjuração grátis utilizada.');
  });
}

/* ------------------ TRAÇOS ------------------ */
function abaTracos(c, d, app) {
  const sp = d.species;
  const cls = d.firstClass;
  const total = d.totalLevel;
  const subclasse = (c.build.classes || []).map(x => {
    const subs = app.comp.subclasses?.[x.id] || BASE_SUBCLASSES[x.id] || [];
    return subs.find(s => s.id === x.subclassId);
  }).filter(Boolean);
  const bloco = (titulo, lista) => `<h4>${titulo}</h4>${lista?.length ? lista.map(t => {
    const travado = Number(t.nivel || 1) > total;
    return `<div class="item-row" style="${travado ? 'opacity:.5' : ''}">
      <div class="grow"><div class="tit">${travado ? '🔒 ' : ''}${esc(t.nome)} <span class="chip">Nível ${t.nivel || 1}</span></div>
      <div class="small muted" style="margin-top:3px">${esc(t.desc || '')}</div></div></div>`;
  }).join('') : '<div class="small muted">Nenhum.</div>'}`;
  return box('<h3>🌿 Traços</h3>' +
    bloco('Espécie: ' + (sp?.nome || ''), sp?.tracos) +
    '<div class="sep"></div>' + bloco('Classe: ' + (cls?.nome || ''), cls?.tracos) +
    (subclasse.length ? '<div class="sep"></div>' + subclasse.map(s => bloco('Subclasse: ' + s.nome, s.caracteristicas)).join('') : ''));
}

/* ------------------ TALENTOS ------------------ */
function abaTalentos(c, d, app) {
  const feats = c.build.feats || [];
  const disp = (app.comp.feats || []).filter(f => !feats.includes(f.id));
  return box(`<h3>🏅 Talentos</h3>
    ${feats.length ? `<div class="lista">${feats.map(id => {
      const f = (app.comp.feats || []).find(x => x.id === id);
      return `<div class="item-row"><div class="grow"><div class="tit">${esc(f?.nome || id)}</div><div class="small muted">${esc(f?.desc || '')}</div></div><button class="icon-btn" data-tirar-feat="${esc(id)}">✕</button></div>`;
    }).join('')}</div>` : '<div class="muted small">Nenhum talento escolhido.</div>'}
    <div class="sep"></div>
    <div class="row"><select id="novo-feat"><option value="">Escolher talento…</option>${disp.map(f => `<option value="${esc(f.id)}">${esc(f.nome)}</option>`).join('')}</select><button class="btn primary" id="add-feat">Adicionar</button></div>
  </div>`);
}

function bindTalentos(el, c, d, app, salvarChar) {
  el.querySelector('#add-feat').onclick = async () => {
    const id = el.querySelector('#novo-feat').value;
    if (!id) return;
    c.build.feats = [...(c.build.feats || []), id];
    await salvarChar();
  };
  el.querySelectorAll('[data-tirar-feat]').forEach(b => b.onclick = async () => {
    c.build.feats = (c.build.feats || []).filter(x => x !== b.dataset.tirarFeat);
    await salvarChar();
  });
}

/* ------------------ ITENS ------------------ */
function abaItens(c, d, app) {
  const cats = ['Todos', ...new Set((app.comp.items || []).map(i => i.categoria || 'Outros'))];
  const moedas = c.coins || {};
  return box(`<h3>🎒 Biblioteca de Itens</h3>
    <div class="row"><input id="busca-item" placeholder="Buscar item…"><button class="btn primary" id="criar-item">+ Criar item</button></div>
    <div class="pill-tabs" id="cats-item" style="margin-top:8px">${cats.map((x, i) => `<button class="${i === 0 ? 'on' : ''}" data-cat="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <div class="lista" id="lista-biblioteca"></div>
  </div>`) + box(`<h3>Inventário</h3><div class="lista" id="lista-inventario"></div>
    <div class="sep"></div><h4>Bolsa de Moedas</h4>
    <div class="grid3">${[['pl', 'PL'], ['po', 'PO'], ['pe', 'PE'], ['pp', 'PP'], ['pc', 'PC']].map(([k, l]) => `<div><label>${l}</label><input type="number" min="0" data-moeda="${k}" value="${moedas[k] || 0}"></div>`).join('')}</div>
    <div class="row" style="margin-top:10px"><label style="flex:1">Peso total: <b id="peso-total">0</b> kg</label></div>
  </div>`) + box(`<h3>📝 Anotações</h3>
    <div class="field"><input id="busca-nota" placeholder="Buscar anotação…"></div>
    <div class="row"><button class="btn primary" id="nova-nota">+ Nova anotação</button></div>
    <div class="lista" id="lista-notas" style="margin-top:10px"></div>
    <div class="sep"></div><label>Notas gerais (legado)</label><textarea id="notes-legado">${esc(c.notes || '')}</textarea>
    <button class="btn sm" id="salvar-legado" style="margin-top:6px">Salvar notas gerais</button>
  </div>`);
}

function bindItens(el, c, d, app, salvarChar) {
  let cat = 'Todos';
  const biblioteca = () => {
    const q = (el.querySelector('#busca-item')?.value || '').toLowerCase();
    const lista = (app.comp.items || []).filter(i => (cat === 'Todos' || i.categoria === cat) && (i.nome || '').toLowerCase().includes(q));
    el.querySelector('#lista-biblioteca').innerHTML = lista.map(i => `<div class="item-row">
      <div class="grow"><div class="tit">${esc(i.nome)}</div><div class="small muted">${esc(i.categoria || '')} · ${esc(i.custo || '')} · ${i.peso || 0} kg${i.efeito ? ' · ' + esc(i.efeito) : ''}</div></div>
      <button class="btn sm" data-add="${esc(i.id)}">+</button></div>`).join('') || '<div class="empty small">Nenhum item encontrado.</div>';
    el.querySelectorAll('[data-add]').forEach(b => b.onclick = async () => {
      const item = app.comp.items.find(x => x.id === b.dataset.add);
      c.inventory.push({ ...JSON.parse(JSON.stringify(item)), uid: uid(), equipado: false, sintonizado: false });
      await salvarChar(); toast('Item adicionado ao inventário.');
    });
  };
  const inventario = () => {
    c.inventory = c.inventory || [];
    const ib = itemBonus(c.inventory);
    const peso = c.inventory.reduce((s, i) => s + (Number(i.peso) || 0) * (Number(i.qtd) || 1), 0);
    el.querySelector('#peso-total').textContent = peso.toFixed(1);
    el.querySelector('#lista-inventario').innerHTML = c.inventory.map(i => {
      const bonus = Object.entries({ ...(i.bonusAtr || {}), ...(i.bonusPericia || {}) }).map(([k, v]) => `${k} ${sinal(Number(v))}`).join(', ');
      return `<div class="item-row" style="${i.equipado ? 'border-color:var(--gold)' : ''}">
        <div class="grow"><div class="tit">${esc(i.nome)} ${i.qtd > 1 ? '×' + i.qtd : ''}</div>
          <div class="small muted">${esc(i.categoria || '')} · ${i.peso || 0} kg${i.dano ? ' · ' + esc(i.dano) : ''}${i.ca != null ? ' · CA ' + i.ca : ''}${bonus ? ' · ✦ ' + esc(bonus) : ''}${i.reqSint ? ' · requer sintonia' : ''}</div>
          ${i.efeito ? `<div class="small" style="margin-top:3px">${esc(i.efeito)}</div>` : ''}</div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;max-width:150px;justify-content:flex-end">
          <button class="btn sm ${i.equipado ? 'primary' : ''}" data-eq="${esc(i.uid)}">Equipar</button>
          ${i.reqSint ? `<button class="btn sm ${i.sintonizado ? 'primary' : ''}" data-sint="${esc(i.uid)}">Sintonizar</button>` : ''}
          <button class="btn sm" data-edit="${esc(i.uid)}">Editar</button>
          <button class="icon-btn" data-rem="${esc(i.uid)}">✕</button>
        </div></div>`;
    }).join('') || '<div class="empty small">Inventário vazio.</div>';
    el.querySelectorAll('[data-eq]').forEach(b => b.onclick = async () => {
      const i = c.inventory.find(x => x.uid === b.dataset.eq); i.equipado = !i.equipado; await salvarChar();
    });
    el.querySelectorAll('[data-sint]').forEach(b => b.onclick = async () => {
      const i = c.inventory.find(x => x.uid === b.dataset.sint); i.sintonizado = !i.sintonizado; await salvarChar();
    });
    el.querySelectorAll('[data-rem]').forEach(b => b.onclick = async () => {
      if (!await confirmar('Remover este item?')) return;
      c.inventory = c.inventory.filter(x => x.uid !== b.dataset.rem); await salvarChar();
    });
    el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => formularioItem(c.inventory.find(x => x.uid === b.dataset.edit), salvarChar));
  };
  const notas = () => {
    const q = (el.querySelector('#busca-nota')?.value || '').toLowerCase();
    const lista = (c.notesList || []).filter(n => !q || (n.titulo + ' ' + n.texto).toLowerCase().includes(q))
      .sort((a, b) => String(b.data).localeCompare(String(a.data)));
    el.querySelector('#lista-notas').innerHTML = lista.map(n => `<div class="item-row" style="align-items:flex-start">
      <div class="grow"><div class="tit">${esc(n.titulo)} <span class="muted small">${esc(n.data)}</span></div>
        <div class="small" style="white-space:pre-wrap;margin-top:4px">${esc(n.texto)}</div></div>
      <button class="icon-btn" data-delnota="${esc(n.id)}">✕</button></div>`).join('') || '<div class="small muted">Nenhuma anotação.</div>';
    el.querySelectorAll('[data-delnota]').forEach(b => b.onclick = async () => {
      if (!await confirmar('Excluir anotação?')) return;
      c.notesList = (c.notesList || []).filter(n => n.id !== b.dataset.delnota); await salvarChar();
    });
  };
  el.querySelectorAll('#cats-item [data-cat]').forEach(b => b.onclick = () => {
    cat = b.dataset.cat;
    el.querySelectorAll('#cats-item button').forEach(x => x.classList.toggle('on', x === b));
    biblioteca();
  });
  el.querySelector('#busca-item').oninput = biblioteca;
  el.querySelector('#busca-nota').oninput = notas;
  el.querySelector('#criar-item').onclick = () => formularioItem(null, salvarChar);
  el.querySelector('#nova-nota').onclick = async () => {
    const res = await modal('Nova anotação', `<div class="field"><label>Título</label><input id="n-tit"></div>
      <div class="field"><label>Data</label><input id="n-data" value="${hoje()}"></div>
      <div class="field"><label>Texto</label><textarea id="n-texto"></textarea></div>`, [
      { label: 'Cancelar', value: null },
      { label: 'Salvar', classe: 'primary', pegar: w => ({ titulo: w.querySelector('#n-tit').value.trim(), data: w.querySelector('#n-data').value, texto: w.querySelector('#n-texto').value.trim() }) }
    ]);
    if (res?.titulo) { c.notesList = [...(c.notesList || []), { id: uid(), ...res }]; await salvarChar(); notas(); }
  };
  el.querySelector('#salvar-legado').onclick = async () => { c.notes = el.querySelector('#notes-legado').value; await salvarChar(); toast('Notas salvas.'); };
  el.querySelectorAll('[data-moeda]').forEach(i => i.onchange = async () => {
    c.coins = { ...(c.coins || {}), [i.dataset.moeda]: Math.max(0, Number(i.value) || 0) };
    await salvarChar();
  });
  biblioteca(); inventario(); notas();
}

async function formularioItem(item, salvarChar) {
  const app = window.App, c = app.char;
  const edit = !!item;
  const v = item || { nome: '', categoria: 'Equipamentos', qtd: 1, peso: 0, custo: '', efeito: '', dano: '', acerto: 0, bonusDano: 0, ca: '', caDex: false, caDexMax: '', reqSint: false, bonusAtr: {}, bonusPericia: {} };
  const body = `<div class="grid2">
    <div class="field"><label>Nome</label><input id="i-nome" value="${esc(v.nome)}"></div>
    <div class="field"><label>Categoria</label><input id="i-cat" value="${esc(v.categoria)}"></div>
    <div class="field"><label>Quantidade</label><input id="i-qtd" type="number" value="${esc(v.qtd)}"></div>
    <div class="field"><label>Peso (kg)</label><input id="i-peso" type="number" step="0.1" value="${esc(v.peso)}"></div>
    <div class="field"><label>Custo / Rareza</label><input id="i-custo" value="${esc(v.custo)}"></div>
    <div class="field"><label>Dano</label><input id="i-dano" value="${esc(v.dano)}" placeholder="1d8"></div>
    <div class="field"><label>Bônus de acerto</label><input id="i-acerto" type="number" value="${esc(v.acerto || 0)}"></div>
    <div class="field"><label>Bônus de dano</label><input id="i-bdano" type="number" value="${esc(v.bonusDano || 0)}"></div>
    <div class="field"><label>CA</label><input id="i-ca" type="number" value="${esc(v.ca)}"></div>
    <div class="field"><label>CA usa DES? (máx.)</label><input id="i-camax" type="number" value="${esc(v.caDexMax)}" placeholder="vazio = sem limite"></div>
  </div>
  <div class="field"><label>Efeito</label><textarea id="i-efeito">${esc(v.efeito)}</textarea></div>
  <div class="row"><label class="small"><input type="checkbox" id="i-cadex" style="width:auto" ${v.caDex ? 'checked' : ''}> Adicionar DES à CA</label>
    <label class="small"><input type="checkbox" id="i-sint" style="width:auto" ${v.reqSint ? 'checked' : ''}> Requer sintonia</label></div>
  <div class="sep"></div><h4>Bônus de atributo</h4><div class="grid3">
    ${ABILITIES.map(a => `<div><label>${ABILITY_SHORT[a]}</label><input type="number" data-batr="${a}" value="${esc(v.bonusAtr?.[a] || 0)}"></div>`).join('')}
  </div><h4>Bônus de perícia</h4><div class="grid3">
    ${SKILLS.map(s => `<div><label>${esc(s.nome)}</label><input type="number" data-bper="${s.id}" value="${esc(v.bonusPericia?.[s.id] || 0)}"></div>`).join('')}
  </div>`;
  const res = await modal(edit ? 'Editar item' : 'Criar item', body, [
    { label: 'Cancelar', value: null },
    { label: 'Salvar', classe: 'primary', pegar: w => {
      const bonusAtr = {}, bonusPericia = {};
      w.querySelectorAll('[data-batr]').forEach(i => { if (Number(i.value)) bonusAtr[i.dataset.batr] = Number(i.value); });
      w.querySelectorAll('[data-bper]').forEach(i => { if (Number(i.value)) bonusPericia[i.dataset.bper] = Number(i.value); });
      return {
        id: v.id, uid: v.uid || uid(), nome: w.querySelector('#i-nome').value.trim(),
        categoria: w.querySelector('#i-cat').value.trim() || 'Equipamentos',
        qtd: Number(w.querySelector('#i-qtd').value) || 1, peso: Number(w.querySelector('#i-peso').value) || 0,
        custo: w.querySelector('#i-custo').value.trim(), dano: w.querySelector('#i-dano').value.trim(),
        acerto: Number(w.querySelector('#i-acerto').value) || 0, bonusDano: Number(w.querySelector('#i-bdano').value) || 0,
        ca: w.querySelector('#i-ca').value === '' ? null : Number(w.querySelector('#i-ca').value),
        caDex: w.querySelector('#i-cadex').checked, caDexMax: w.querySelector('#i-camax').value === '' ? null : Number(w.querySelector('#i-camax').value),
        reqSint: w.querySelector('#i-sint').checked, efeito: w.querySelector('#i-efeito').value.trim(),
        bonusAtr, bonusPericia, equipado: !!v.equipado, sintonizado: !!v.sintonizado
      };
    } }
  ]);
  if (!res?.nome) return;
  if (edit) Object.assign(item, res); else c.inventory.push(res);
  await salvarChar(); toast('Item salvo.');
}

/* ------------------ MAPAS ------------------ */
function abaMapas(c, d, app) {
  const maps = (app.campData?.maps || []).filter(m => m.compartilhado !== false);
  return box(`<h3>🗺 Mapas da Mesa</h3>
    ${maps.length ? maps.map(m => `<div class="card" style="background:var(--card2)">
      <div style="font-weight:700;margin-bottom:8px">${esc(m.nome)}</div>
      ${/^https?:\/\//.test(m.url || '') ? `<img src="${esc(m.url)}" alt="${esc(m.nome)}" style="width:100%;border-radius:8px">`
        : `<img src="${esc(m.url || '')}" alt="${esc(m.nome)}" style="width:100%;border-radius:8px">`}
      ${(m.pins || []).length ? `<div class="small muted" style="margin-top:6px">📍 ${m.pins.map(p => esc(p.nome || 'Pino')).join(' · ')}</div>` : ''}
    </div>`).join('') : '<div class="empty">O Mestre ainda não compartilhou mapas.</div>'}
  </div>`);
}

/* ------------------ CONTA ------------------ */
function abaConta(c, d, app) {
  return box(`<h3>⚙ Conta e Personagem</h3>
    <div class="field"><label>Nome do personagem</label><input id="c-nome" value="${esc(c.name)}"></div>
    <div class="field"><label>Altura</label><input id="c-altura" value="${esc(c.altura || '')}"></div>
    <div class="field"><label>Alinhamento</label><select id="c-alin">${ALIGNMENTS.map(a => `<option ${a === c.alinhamento ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></div>
    <button class="btn primary" id="conta-salvar">Salvar</button>
    <div class="sep"></div>
    <p class="small muted">Conta: ${esc(app.user?.email || '')} · Modo: ${app.backend.isDemo ? 'demo (local)' : 'Firebase'}</p>
    <div class="row"><button class="btn" id="conta-sair">Sair</button>${app.backend.isDemo ? '<a class="btn" href="index.html">Página inicial</a>' : ''}</div>
  </div>`);
}

function bindConta(el, c, d, app, salvarChar) {
  el.querySelector('#conta-salvar').onclick = async () => {
    c.name = el.querySelector('#c-nome').value.trim() || c.name;
    c.altura = el.querySelector('#c-altura').value.trim();
    c.alinhamento = el.querySelector('#c-alin').value;
    await salvarChar(); toast('Salvo.');
  };
  el.querySelector('#conta-sair').onclick = async () => {
    if (app.backend.isDemo) return toast('No modo demo não é preciso sair.');
    await app.backend.signOut();
  };
}

/* ------------------ CRIAÇÃO / EDIÇÃO DE PERSONAGEM ------------------ */
export async function abrirNovoPersonagem(app, salvarChar, setChar, existente = null) {
  const comp = app.comp;
  const espList = [...(comp.species || BASE_SPECIES), ...EXTRA_SPECIES].filter((s, i, arr) => arr.findIndex(x => x.id === s.id) === i);
  const clsList = comp.classes || BASE_CLASSES;
  let sp = espList.find(s => s.id === existente?.build?.speciesId) || espList[0];
  let cls = clsList.find(c => c.id === existente?.build?.classes?.[0]?.id) || clsList[0];
  const attrsIniciais = existente?.build?.abilities || Object.fromEntries(ABILITIES.map(a => [a, 10]));
  const escolhasAtuais = { atributo: '', pericia: '', ...(existente?.build?.especie || {}) };
  const bonusEspecie = () => {
    const b = { ...(sp.atributos || {}) };
    if (escolhasAtuais.atributo) b[escolhasAtuais.atributo] = (b[escolhasAtuais.atributo] || 0) + 1;
    return b;
  };
  let metodo = existente ? (existente.build?.pointBuy?.base ? 'compra' : 'livre') : 'compra';
  let pbBase = existente?.build?.pointBuy?.base
    ? { ...Object.fromEntries(ABILITIES.map(a => [a, POINT_BUY_MIN])), ...existente.build.pointBuy.base }
    : Object.fromEntries(ABILITIES.map(a => [a, POINT_BUY_MIN]));
  if (existente && !existente.build?.pointBuy?.base) pbBase = pointBuyBaseFromAbilities(attrsIniciais, bonusEspecie(), escolhasAtuais.atributo);

  const conteudo = () => `<div class="grid2">
    <div class="field"><label>Nome</label><input id="p-nome" value="${esc(existente?.name || '')}" placeholder="Nome do aventureiro"></div>
    <div class="field"><label>Espécie</label><select id="p-spec">${espList.map(s => `<option value="${esc(s.id)}" ${s.id === sp.id ? 'selected' : ''}>${esc(s.nome)}</option>`).join('')}</select></div>
    <div class="field"><label>Classe</label><select id="p-cls">${clsList.map(c => `<option value="${esc(c.id)}" ${c.id === cls.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></div>
    <div class="field"><label>Subclasse</label><select id="p-sub"><option value="">Nenhuma</option>${(comp.subclasses?.[cls.id] || BASE_SUBCLASSES[cls.id] || []).map(s => `<option value="${esc(s.id)}" ${s.id === existente?.build?.classes?.[0]?.subclassId ? 'selected' : ''}>${esc(s.nome)}</option>`).join('')}</select></div>
    <div class="field"><label>Nível</label><input id="p-nivel" type="number" min="1" max="20" value="${esc(existente?.build?.classes?.[0]?.level || 1)}"></div>
    <div class="field"><label>Altura</label><input id="p-altura" value="${esc(existente?.altura || '')}" placeholder="1,70 m"></div>
  </div>
  <div class="field"><label>Alinhamento</label><select id="p-alin">${ALIGNMENTS.map(a => `<option ${a === (existente?.alinhamento || 'Sem alinhamento') ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></div>
  <div id="p-escolhas"></div>
  <h4>Atributos</h4>
  <div class="row pb-metodo">
    <label class="small" style="display:flex;gap:6px;align-items:center;font-weight:600"><input type="radio" name="p-metodo" value="compra" ${metodo === 'compra' ? 'checked' : ''} style="width:auto"> Compra de pontos (${POINT_BUY_TOTAL} pts)</label>
    <label class="small" style="display:flex;gap:6px;align-items:center;font-weight:600"><input type="radio" name="p-metodo" value="livre" ${metodo === 'livre' ? 'checked' : ''} style="width:auto"> Entrada livre</label>
  </div>
  <div id="p-compra" class="${metodo === 'compra' ? '' : 'hide'}">
    <div class="pb-head"><span class="small muted">Base ${POINT_BUY_MIN}–${POINT_BUY_MAX} antes dos bônus · ${Object.entries(POINT_BUY_COST).map(([v, c]) => `${v}=${c}`).join(', ')}</span><span class="chip gold" id="pb-rest"></span></div>
    <div id="pb-lista"></div>
    <div class="row" style="margin-top:8px"><button type="button" class="btn sm" id="pb-distribuir">Distribuir pontos</button><button type="button" class="btn sm" id="pb-zerar">Zerar (${POINT_BUY_MIN})</button></div>
  </div>
  <div id="p-livre" class="${metodo === 'livre' ? '' : 'hide'}">
    <div class="grid3">${ABILITIES.map(a => `<div><label>${ABILITY_LABELS[a]}</label><input type="number" min="1" max="30" data-attr="${a}" value="${attrsIniciais[a] ?? 10}"></div>`).join('')}</div>
    <div class="small muted" style="margin-top:5px">Valores digitados antes dos bônus de espécie.</div>
  </div>
  <h4>Perícias</h4><div class="grid3">${SKILLS.map(s => `<label class="small" style="display:flex;gap:6px;align-items:center;font-weight:400"><input type="checkbox" data-skill="${s.id}" style="width:auto" ${(existente?.build?.skillProfs || []).includes(s.id) ? 'checked' : ''}> ${esc(s.nome)}</label>`).join('')}</div>`;

  const res = await modal(existente ? 'Editar personagem' : '+ Novo personagem', conteudo(), [
    { label: 'Cancelar', value: null },
    { label: existente ? 'Salvar' : 'Criar', classe: 'primary', pegar: w => {
      const escolhas = {};
      w.querySelectorAll('[data-esc]').forEach(s => { escolhas[s.dataset.esc] = s.value; });
      const bonus = sp.atributos || {};
      const modo = w.querySelector('[name="p-metodo"]:checked')?.value || 'compra';
      const base = modo === 'compra' ? pbBase : Object.fromEntries(ABILITIES.map(a => [a, Number(w.querySelector(`[data-attr="${a}"]`).value) || 10]));
      const abilities = {};
      ABILITIES.forEach(a => { abilities[a] = Math.min(30, (Number(base[a]) || 10) + (bonus[a] || 0)); });
      if (escolhas.atributo) abilities[escolhas.atributo] = Math.min(30, abilities[escolhas.atributo] + 1);
      return {
        name: w.querySelector('#p-nome').value.trim() || 'Aventureiro',
        speciesId: sp.id,
        classes: [{ id: cls.id, level: Number(w.querySelector('#p-nivel').value) || 1, subclassId: w.querySelector('#p-sub').value || undefined }],
        abilities,
        pointBuy: modo === 'compra' ? { base: { ...pbBase }, total: POINT_BUY_TOTAL } : null,
        skillProfs: [...w.querySelectorAll('[data-skill]:checked')].map(x => x.dataset.skill),
        escolhas, altura: w.querySelector('#p-altura').value.trim(), alinhamento: w.querySelector('#p-alin').value
      };
    }, validar: w => {
      if ((w.querySelector('[name="p-metodo"]:checked')?.value || 'compra') !== 'compra') return true;
      const rest = pointBuyRemaining(pbBase);
      if (rest !== 0) { toast(`Gaste todos os ${POINT_BUY_TOTAL} pontos (faltam ${rest}).`, 'err'); return false; }
      return true;
    } }
  ], (w) => {
    const custoSubida = (v) => pointBuyCost(v + 1) - pointBuyCost(v);
    const pintarCompra = () => {
      const rest = pointBuyRemaining(pbBase);
      const bonus = bonusEspecie();
      const chip = w.querySelector('#pb-rest');
      chip.textContent = rest === 0 ? `${POINT_BUY_TOTAL} / ${POINT_BUY_TOTAL} pts gastos ✓` : `${rest} pt${rest === 1 ? '' : 's'} restante${rest === 1 ? '' : 's'}`;
      chip.className = 'chip ' + (rest === 0 ? 'green' : 'gold');
      w.querySelector('#pb-lista').innerHTML = ABILITIES.map(a => {
        const base = pbBase[a];
        const final = Math.min(30, base + (bonus[a] || 0));
        const podeSubir = base < POINT_BUY_MAX && custoSubida(base) <= rest;
        return `<div class="pb-row">
          <div class="pb-name"><b>${ABILITY_SHORT[a]}</b><span class="muted small"> ${ABILITY_LABELS[a]}</span></div>
          <button type="button" class="btn sm" data-pb="-" data-a="${a}" ${base <= POINT_BUY_MIN ? 'disabled' : ''} aria-label="Diminuir ${ABILITY_LABELS[a]}">−</button>
          <span class="pb-val">${base}</span>
          <button type="button" class="btn sm" data-pb="+" data-a="${a}" ${podeSubir ? '' : 'disabled'} aria-label="Aumentar ${ABILITY_LABELS[a]}">+</button>
          <div class="pb-final"><span class="muted small">final</span> <b>${final}</b> <span class="muted small">(${fmt(mod(final))})</span></div>
        </div>`;
      }).join('');
    };
    const pintarEscolhas = () => {
      const box = w.querySelector('#p-escolhas');
      box.innerHTML = (sp.escolhas || []).map(ch => `<div class="field"><label>${esc(ch.nome)}</label>
        <select data-esc="${esc(ch.id)}"><option value="">Escolha…</option>${ch.opcoes.map(o => {
          const label = SKILLS.find(s => s.id === o)?.nome || ABILITY_LABELS[o] || o;
          const atual = escolhasAtuais[ch.id] || '';
          return `<option value="${esc(o)}" ${o === atual ? 'selected' : ''}>${esc(label)}</option>`;
        }).join('')}</select></div>`).join('');
      box.querySelectorAll('[data-esc]').forEach(s => s.onchange = () => {
        escolhasAtuais[s.dataset.esc] = s.value;
        pintarCompra();
      });
    };
    const pintarSubs = () => {
      const subs = comp.subclasses?.[cls.id] || BASE_SUBCLASSES[cls.id] || [];
      w.querySelector('#p-sub').innerHTML = '<option value="">Nenhuma</option>' + subs.map(s => `<option value="${esc(s.id)}" ${s.id === existente?.build?.classes?.[0]?.subclassId ? 'selected' : ''}>${esc(s.nome)}</option>`).join('');
    };
    w.querySelector('#pb-lista').onclick = e => {
      const btn = e.target.closest('[data-pb]');
      if (!btn) return;
      const a = btn.dataset.a, dir = btn.dataset.pb === '+' ? 1 : -1;
      const atual = pbBase[a], alvo = clamp(atual + dir, POINT_BUY_MIN, POINT_BUY_MAX);
      if (alvo === atual) return;
      const custo = pointBuyCost(alvo) - pointBuyCost(atual);
      if (pointBuyRemaining(pbBase) - custo < 0) return toast('Pontos insuficientes.', 'err');
      pbBase[a] = alvo;
      pintarCompra();
    };
    w.querySelector('#pb-zerar').onclick = () => { ABILITIES.forEach(a => { pbBase[a] = POINT_BUY_MIN; }); pintarCompra(); };
    w.querySelector('#pb-distribuir').onclick = () => {
      let guarda = 0;
      while (pointBuyRemaining(pbBase) > 0 && guarda++ < 100) {
        const ordem = [...ABILITIES].sort((x, y) => (Number(y === cls.principal) - Number(x === cls.principal)) || (pbBase[y] - pbBase[x]));
        const alvo = ordem.find(a => pbBase[a] < POINT_BUY_MAX && custoSubida(pbBase[a]) <= pointBuyRemaining(pbBase));
        if (!alvo) break;
        pbBase[alvo] += 1;
      }
      pintarCompra();
    };
    w.querySelectorAll('[name="p-metodo"]').forEach(r => r.onchange = () => {
      metodo = r.value;
      w.querySelector('#p-compra').classList.toggle('hide', metodo !== 'compra');
      w.querySelector('#p-livre').classList.toggle('hide', metodo !== 'livre');
    });
    w.querySelector('#p-spec').onchange = e => { sp = espList.find(s => s.id === e.target.value) || sp; pintarEscolhas(); pintarCompra(); };
    w.querySelector('#p-cls').onchange = e => { cls = clsList.find(c => c.id === e.target.value) || cls; pintarSubs(); };
    pintarEscolhas();
    pintarCompra();
  });
  if (!res) return;
  const dados = {
    ...(existente || {}),
    ownerUid: app.user.uid,
    campaignId: existente?.campaignId || '',
    campaignName: existente?.campaignName || '',
    name: res.name, altura: res.altura, alinhamento: res.alinhamento,
    build: {
      ...(existente?.build || {}),
      speciesId: res.speciesId, classes: res.classes, abilities: res.abilities,
      pointBuy: res.pointBuy,
      skillProfs: res.skillProfs,
      especie: { atributo: res.escolhas.atributo || '', pericia: res.escolhas.pericia || '' }
    }
  };
  const char = existente ? Object.assign(existente, buildCharacter(dados)) : buildCharacter(dados);
  char.id = existente?.id || uid();
  await salvarChar(char);
  if (!existente) setChar(char.id);
  toast(existente ? 'Personagem atualizado.' : 'Personagem criado!');
}

export async function abrirMesa(app, salvarChar) {
  const res = await modal('Entrar numa mesa', `<p class="small muted">Digite o código da sala fornecido pelo Mestre (ex.: 2SF-4NF).</p>
    <div class="field"><label>Código da mesa</label><input id="m-codigo" placeholder="XXXX-XXX" style="text-transform:uppercase"></div>`, [
    { label: 'Cancelar', value: null },
    { label: 'Entrar', classe: 'primary', pegar: w => w.querySelector('#m-codigo').value.trim().toUpperCase() }
  ]);
  if (!res) return;
  try {
    const camp = await app.backend.joinCampaign(res, app.char?.id || null, app.user.uid);
    if (app.char) { app.char.campaignId = camp.id; app.char.campaignName = camp.nome; await salvarChar(app.char); }
    toast('Você entrou na mesa ' + camp.nome + '!');
  } catch (e) { toast(e.message || 'Código inválido.', 'err'); }
}
