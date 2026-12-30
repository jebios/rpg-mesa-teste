// Ordem de iniciativa e controle de turnos.
import { rollDie } from './dice-v3.js';

export function montarOrdem(entradas) {
  const lista = (entradas || []).map(e => ({
    ref: e.ref,
    nome: e.nome || '',
    tipo: e.tipo || 'pc',
    iniciativa: Number.isFinite(Number(e.iniciativa)) ? Number(e.iniciativa) : 0,
    desempate: Number(e.desempate) || 0
  }));
  return lista.sort((a, b) => (b.iniciativa - a.iniciativa) || (b.desempate - a.desempate) || String(a.nome).localeCompare(String(b.nome), 'pt-BR'));
}

export function rolarIniciativa(combate, bonusPorRef = {}) {
  const ordem = montarOrdem((combate?.ordem || []).map(c => ({
    ...c,
    iniciativa: rollDie(20) + (Number(bonusPorRef[c.ref]) || 0),
    desempate: Number(bonusPorRef[c.ref]) || 0
  })));
  return { ...(combate || {}), ordem, rodada: 1, turno: 0, ativo: true };
}

export function proximoTurno(combate) {
  if (!combate?.ordem?.length) return combate;
  const turno = (Number(combate.turno) || 0) + 1;
  if (turno >= combate.ordem.length) return { ...combate, turno: 0, rodada: (Number(combate.rodada) || 1) + 1 };
  return { ...combate, turno };
}

export function encerrarCombate() {
  return { ordem: [], rodada: 0, turno: 0, ativo: false };
}

export function adicionarCombatente(combate, entrada) {
  const ordem = montarOrdem([...(combate?.ordem || []), { ...entrada, desempate: Number(entrada.desempate) || 0 }]);
  return { ...(combate || {}), ordem, ativo: true, rodada: combate?.rodada || 1, turno: combate?.turno || 0 };
}

export function removerCombatente(combate, ref) {
  const ordem = (combate?.ordem || []).filter(c => c.ref !== ref);
  const turno = Math.min(Number(combate?.turno) || 0, Math.max(0, ordem.length - 1));
  return { ...(combate || {}), ordem, turno, ativo: ordem.length > 0 };
}
