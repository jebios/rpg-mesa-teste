// Rolagem de dados: "2d6+3", "1d20", "4", "d8-1", com vantagem/desvantagem.
export function rollDie(sides) {
  return Math.floor(Math.random() * sides) + 1;
}

export function rollExpr(expr, { vantagem = false, desvantagem = false } = {}) {
  const txt = String(expr || '1d20').trim().toLowerCase().replace(/\s+/g, '');
  const m = txt.match(/^(\d*)d(\d+)(([+-])(\d+))?$/);
  let total = 0;
  let detalhe = '';
  if (m) {
    const qtd = m[1] ? Number(m[1]) : 1;
    const sides = Number(m[2]);
    const mod = m[4] ? (m[4] === '-' ? -Number(m[5]) : Number(m[5])) : 0;
    const rolls = [];
    if (qtd === 1 && sides === 20 && (vantagem || desvantagem) && !(vantagem && desvantagem)) {
      const a = rollDie(20), b = rollDie(20);
      rolls.push(vantagem ? Math.max(a, b) : Math.min(a, b));
      detalhe = `[${a},${b}→${rolls[0]}]`;
    } else {
      for (let i = 0; i < Math.min(100, qtd); i++) rolls.push(rollDie(sides));
      detalhe = `[${rolls.join('+')}]`;
    }
    total = rolls.reduce((s, r) => s + r, 0) + mod;
  } else if (/^[+-]?\d+$/.test(txt)) {
    total = Number(txt);
    detalhe = String(total);
  } else {
    total = rollDie(20);
    detalhe = `[${total}] (d20)`;
  }
  return { total, detalhe };
}

export const d20 = (opts) => rollExpr('1d20', opts);
