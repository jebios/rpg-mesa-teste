let deferred = null;

export function initPWA() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferred = e;
    const btn = document.getElementById('btn-instalar');
    if (btn) btn.classList.remove('hide');
  });
  const btn = document.getElementById('btn-instalar');
  if (btn) btn.onclick = async () => {
    if (!deferred) return toast('Use o menu do navegador → "Adicionar à tela inicial".');
    deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    btn.classList.add('hide');
  };
  window.addEventListener('appinstalled', () => {
    const b = document.getElementById('btn-instalar');
    if (b) b.classList.add('hide');
  });
}

function toast(m) {
  let box = document.getElementById('toast-box');
  if (!box) { box = document.createElement('div'); box.id = 'toast-box'; box.className = 'toast-box'; document.body.appendChild(box); }
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = m; box.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}
