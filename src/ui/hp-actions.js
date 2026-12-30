import { addDamage, addHealing, addTempHp, newBattle } from '../core/rules.js';

export function acoesPV(char, salvar) {
  return {
    dano(n) { char.state = addDamage(char.state, n); return salvar(); },
    cura(n) { char.state = addHealing(char.state, n); return salvar(); },
    temporario(n) { char.state = addTempHp(char.state, n); return salvar(); },
    novaBatalha() { char.state = newBattle(char.state); return salvar(); }
  };
}
