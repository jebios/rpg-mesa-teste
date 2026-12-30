// Normalização do compêndio: injeta conteúdo extra só quando o id não existe.
import {
  BASE_SPECIES, EXTRA_SPECIES, BASE_CLASSES, BASE_SUBCLASSES, __EX_SUBS,
  BASE_FEATS, BASE_BACKGROUNDS, EXTRA_SPELLS, EXTRA_SPELLS2, __EX_GEAR, __EX_POT
} from '../core/rules.js';

function pushNew(list, extras) {
  for (const e of extras) if (!list.some(x => x && x.id === e.id)) list.push(e);
}

export function normalizeCompendium(raw = {}) {
  const c = {
    species: [...(raw.species || [])],
    classes: [...(raw.classes || [])],
    subclasses: { ...(raw.subclasses || {}) },
    spells: [...(raw.spells || [])],
    items: [...(raw.items || [])],
    feats: [...(raw.feats || [])],
    backgrounds: [...(raw.backgrounds || [])],
    ...raw
  };
  pushNew(c.species, [...BASE_SPECIES, ...EXTRA_SPECIES]);
  pushNew(c.classes, BASE_CLASSES);
  pushNew(c.spells, [...EXTRA_SPELLS, ...EXTRA_SPELLS2]);
  pushNew(c.items, [...__EX_GEAR, ...__EX_POT]);
  pushNew(c.feats, BASE_FEATS);
  pushNew(c.backgrounds, BASE_BACKGROUNDS);
  for (const [cls, subs] of [...Object.entries(BASE_SUBCLASSES), ...__EX_SUBS]) {
    c.subclasses[cls] = c.subclasses[cls] || [];
    for (const s of (Array.isArray(subs) ? subs : [subs])) if (!c.subclasses[cls].some(x => x.id === s.id)) c.subclasses[cls].push(s);
  }
  return c;
}

export async function loadCompendium(basePath = 'data') {
  let raw = {};
  try {
    const r = await fetch(`${basePath}/compendio.json`);
    if (r.ok) raw = await r.json();
  } catch (_) { /* usa embutido */ }
  try {
    const r = await fetch(`${basePath}/spells.json`);
    if (r.ok) {
      const sp = await r.json();
      raw.spells = [...(raw.spells || []), ...(Array.isArray(sp) ? sp : sp.spells || [])];
    }
  } catch (_) { /* opcional */ }
  return normalizeCompendium(raw);
}

export function subclassFor(compendium, classId, subclassId) {
  return (compendium?.subclasses?.[classId] || []).find(s => s.id === subclassId) || null;
}

export function spellsForClass(compendium, classId, level = 1) {
  return (compendium?.spells || []).filter(s => (s.classes || []).includes(classId) && (Number(s.nivel) || 0) <= Math.ceil(level / 2));
}
