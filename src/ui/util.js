export const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const hoje = () => new Date().toISOString().slice(0, 10);
export const dataHora = (ts) => ts ? new Date(ts).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

export function toast(msg, tipo = 'ok') {
  let box = document.getElementById('toast-box');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toast-box';
    box.className = 'toast-box';
    document.body.appendChild(box);
  }
  const el = document.createElement('div');
  el.className = 'toast ' + tipo;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3600);
}

export function modal(titulo, conteudo, botoes = [], onMount = null) {
  return new Promise(resolve => {
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML = `<div class="modal"><div class="modal-head"><b>${esc(titulo)}</b><button class="icon-btn" data-fechar>✕</button></div><div class="modal-body">${conteudo}</div><div class="modal-foot"></div></div>`;
    const close = (val) => { wrap.remove(); resolve(val); };
    wrap.querySelector('[data-fechar]').onclick = () => close(null);
    wrap.addEventListener('click', e => { if (e.target === wrap) close(null); });
    const foot = wrap.querySelector('.modal-foot');
    (botoes.length ? botoes : [{ label: 'Fechar', value: true }]).forEach(b => {
      const btn = document.createElement('button');
      btn.className = 'btn ' + (b.classe || 'primary');
      btn.textContent = b.label;
      btn.onclick = () => {
        const val = b.pegar ? b.pegar(wrap) : b.value;
        if (b.validar && !b.validar(wrap)) return;
        close(val);
      };
      foot.appendChild(btn);
    });
    document.body.appendChild(wrap);
    if (onMount) onMount(wrap);
  });
}

export function confirmar(msg) {
  return modal('Confirmar', `<p>${esc(msg)}</p>`, [
    { label: 'Cancelar', value: false },
    { label: 'Confirmar', value: true, classe: 'danger' }
  ]);
}

export function promptTexto(titulo, label, valor = '') {
  return modal(titulo, `<label>${esc(label)}</label><input id="_prompt" value="${esc(valor)}">`, [
    { label: 'Cancelar', value: null },
    { label: 'Salvar', classe: 'primary', pegar: w => w.querySelector('#_prompt').value.trim() }
  ]);
}

export function baixarJson(nome, obj) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// Reduz foto a miniatura JPEG 256x256 em data URL.
export function miniatura(file, tamanho = 256) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve('');
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = tamanho;
        const ctx = canvas.getContext('2d');
        const side = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, tamanho, tamanho);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export const sinal = (n) => (n >= 0 ? '+' + n : '' + n);
