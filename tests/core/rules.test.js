import { describe, it, expect } from 'vitest';
import { buildCharacter, derive, mod, profBonus, itemBonus, speciesSpellsFor, speciesCast, weaponAttack } from '../../src/core/rules.js';
import { normalizeCompendium } from '../../src/compendium/loader.js';

describe('regras de personagem', () => {
  it('modificador e bônus de proficiência', () => {
    expect(mod(10)).toBe(0);
    expect(mod(16)).toBe(3);
    expect(mod(8)).toBe(-1);
    expect(profBonus(1)).toBe(2);
    expect(profBonus(5)).toBe(3);
    expect(profBonus(9)).toBe(4);
  });

  it('buildCharacter preenche PV e espaços de magia', () => {
    const c = buildCharacter({ name: 'Lyra', build: { speciesId: 'elfo-drow', classes: [{ id: 'mago', level: 3 }], abilities: { int: 16, con: 12 } } });
    const d = derive(c, normalizeCompendium({}));
    expect(d.totalLevel).toBe(3);
    expect(d.pvMax).toBe(17); // d6 + 2*(4) + 3*1 (CON 12)
    expect(d.slotsDefault[1]).toBe(4);
    expect(d.skills.percepcao.item).toBe(0);
  });

  it('bônus de item exige equipado e sintonia quando reqSint', () => {
    const inv = [
      { nome: 'Anel', equipado: true, reqSint: true, sintonizado: false, bonusAtr: { int: 4 } },
      { nome: 'Manto', equipado: true, bonusPericia: { furtividade: 2 } }
    ];
    expect(itemBonus(inv)).toEqual({ bonusAtr: { for:0,des:0,con:0,int:0,sab:0,car:0 }, bonusPericia: { furtividade: 2 } });
    inv[0].sintonizado = true;
    expect(itemBonus(inv).bonusAtr.int).toBe(4);
  });

  it('atributo com bônus de item respeita teto 30', () => {
    const c = buildCharacter({ build: { abilities: { for: 29 } }, inventory: [{ nome: 'Cinto', equipado: true, bonusAtr: { for: 5 } }] });
    expect(derive(c, normalizeCompendium({})).abilities.for).toBe(30);
  });

  it('magias de espécie desbloqueiam por nível total e grátis', () => {
    const comp = normalizeCompendium({});
    const c = buildCharacter({ build: { speciesId: 'elfo-drow', classes: [{ id: 'guerreiro', level: 5 }] } });
    const magias = speciesSpellsFor(c, comp);
    expect(magias.map(m => m.id)).toEqual(['luzes-dancantes', 'fogo-das-fadas', 'escuridao']);
    expect(magias[0].gratis).toBe(true);
    expect(speciesCast(c, comp).cd).toBe(8 + 3 + mod(10));
  });

  it('ataque de arma soma acerto e bônus de dano do item', () => {
    const c = buildCharacter({ build: { classes: [{ id: 'guerreiro', level: 1 }], abilities: { for: 16 } } });
    const atk = weaponAttack(c, { dano: '1d8', acerto: 1, bonusDano: 2 });
    expect(atk.acerto).toBe(3 + 2 + 1);
    expect(atk.bonusDano).toBe(3 + 2);
  });
});
