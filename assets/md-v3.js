import { esc } from './util-v3.js';

// Markdown mínimo (títulos, negrito, itálico, listas, parágrafos, links seguros).
export function md(texto) {
  const linhas = String(texto || '').replace(/\r/g, '').split('\n');
  let out = '', emLista = false, paragrafo = [];
  const inline = (s) => esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\*(.+?)\*/g, '<i>$1</i>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/\[(.+?)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  const flush = () => {
    if (paragrafo.length) { out += '<p>' + inline(paragrafo.join(' ')) + '</p>'; paragrafo = []; }
    if (emLista) { out += '</ul>'; emLista = false; }
  };
  for (const l of linhas) {
    const h = l.match(/^(#{1,4})\s+(.*)$/);
    const li = l.match(/^\s*[-*]\s+(.*)$/);
    if (!l.trim()) { flush(); continue; }
    if (h) { flush(); const n = h[1].length; out += `<h${n + 1}>${inline(h[2])}</h${n + 1}>`; continue; }
    if (li) { if (paragrafo.length) { out += '<p>' + inline(paragrafo.join(' ')) + '</p>'; paragrafo = []; } if (!emLista) { out += '<ul>'; emLista = true; } out += `<li>${inline(li[1])}</li>`; continue; }
    if (emLista) { out += '</ul>'; emLista = false; }
    paragrafo.push(l.trim());
  }
  flush();
  return out;
}
