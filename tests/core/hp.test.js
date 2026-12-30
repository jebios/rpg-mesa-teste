import { describe, it, expect } from 'vitest';
import { addDamage, addHealing, addTempHp, newBattle, recordHit, shortRest, longRest, coinsToCopper, fromCopper } from '../../src/core/rules.js';

describe('PV e descansos', () => {
  const base = { hp: { current: 12, max: 20, temp: 3 }, speciesUses: {}, exhaustion: 1, concentration: 'escuridao', dealt: { hits: [], last: 0 } };

  it('PV temporários absorvem dano antes dos PV reais', () => {
    expect(addDamage(base, 5).hp).toEqual({ current: 12, max: 20, temp: 0 });
    expect(addDamage(base, 9).hp).toEqual({ current: 6, max: 20, temp: 0 });
  });

  it('cura não passa do máximo e PV temporário usa o maior valor', () => {
    expect(addHealing(base, 20).hp.current).toBe(20);
    expect(addTempHp(base, 2).hp.temp).toBe(3);
    expect(addTempHp(base, 7).hp.temp).toBe(7);
  });

  it('Nova batalha guarda o total causado e zera os acertos', () => {
    let s = recordHit(base, 6);
    s = recordHit(s, 4);
    s = newBattle(s);
    expect(s.dealt).toEqual({ hits: [], last: 10 });
  });

  it('descanso longo restaura PV, zera usos de espécie e reduz exaustão', () => {
    const s = longRest({ ...base, speciesUses: { 'luzes-dancantes': true } });
    expect(s.hp).toEqual({ current: 20, max: 20, temp: 0 });
    expect(s.speciesUses).toEqual({});
    expect(s.exhaustion).toBe(0);
    expect(s.concentration).toBe('');
    expect(shortRest(base).hp.current).toBe(12);
  });

  it('conversão de moedas', () => {
    expect(coinsToCopper({ po: 2, pe: 1, pc: 5 })).toBe(255);
    expect(fromCopper(255, 'po')).toBe(2);
  });
});
