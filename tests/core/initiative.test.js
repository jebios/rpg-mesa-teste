import { describe, it, expect } from 'vitest';
import { montarOrdem, rolarIniciativa, proximoTurno, encerrarCombate, adicionarCombatente, removerCombatente } from '../../src/core/initiative.js';
import { rollExpr } from '../../src/core/dice.js';

describe('iniciativa', () => {
  it('ordena por iniciativa decrescente com desempate', () => {
    const o = montarOrdem([{ nome: 'A', iniciativa: 12 }, { nome: 'B', iniciativa: 18 }, { nome: 'C', iniciativa: 12, desempate: 3 }]);
    expect(o.map(x => x.nome)).toEqual(['B', 'C', 'A']);
  });

  it('rola iniciativa adicionando bônus e inicia na rodada 1', () => {
    const c = rolarIniciativa({ ordem: [{ ref: 'pc:1', nome: 'Lyra', tipo: 'pc' }] }, { 'pc:1': 3 });
    expect(c.ordem[0].iniciativa).toBeGreaterThanOrEqual(4);
    expect(c.ordem[0].iniciativa).toBeLessThanOrEqual(23);
    expect(c.rodada).toBe(1);
    expect(c.ativo).toBe(true);
  });

  it('avança turnos e incrementa a rodada', () => {
    const c = { ordem: [{ ref: 'pc:1', nome: 'A' }, { ref: 'npc:1', nome: 'B' }], turno: 0, rodada: 1, ativo: true };
    expect(proximoTurno(c).turno).toBe(1);
    expect(proximoTurno(proximoTurno(c))).toMatchObject({ turno: 0, rodada: 2 });
  });

  it('adiciona, remove e encerra', () => {
    let c = adicionarCombatente({}, { ref: 'pc:1', nome: 'A', iniciativa: 15 });
    c = removerCombatente(c, 'pc:1');
    expect(c.ordem).toHaveLength(0);
    expect(encerrarCombate().ativo).toBe(false);
  });

  it('rolagem de expressões e vantagem', () => {
    expect(rollExpr('2d6+3').total).toBeGreaterThanOrEqual(5);
    expect(rollExpr('10').total).toBe(10);
    expect(rollExpr('1d20', { vantagem: true }).detalhe).toContain('→');
  });
});
