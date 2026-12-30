// Efeitos e condições simples usados na mesa.
export const CONDITIONS = ['Agravado', 'Atordoado', 'Cego', 'Caído', 'Encantado', 'Envenenado', 'Exausto', 'Incapacitado', 'Invisível', 'Paralisado', 'Petrificado', 'Surpreendido', 'Amedrontado', 'Contido'];

export function toggleCondition(state, cond) {
  const list = new Set(state?.conditions || []);
  if (list.has(cond)) list.delete(cond); else list.add(cond);
  return { ...(state || {}), conditions: [...list] };
}

export function setConcentration(state, spell) {
  return { ...(state || {}), concentration: spell || '' };
}

export function rollDrop(drop) {
  const chance = drop?.chance == null ? 100 : Number(drop.chance);
  if (Math.random() * 100 > chance) return null;
  const expr = String(drop?.qtd || '1');
  let qtd = 1;
  if (/^\d+d\d+$/i.test(expr)) {
    const [n, s] = expr.toLowerCase().split('d').map(Number);
    qtd = Array.from({ length: n }, () => Math.floor(Math.random() * s) + 1).reduce((a, b) => a + b, 0);
  } else qtd = Math.max(1, Number(expr) || 1);
  return { ...drop, qtd };
}
