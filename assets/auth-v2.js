import { esc, toast } from './util-v2.js';

export function renderAuth(root, backend, titulo, aoEntrar) {
  let modo = 'entrar';
  const pintar = () => {
    root.innerHTML = `<div class="auth-wrap">
      <div class="card">
        <h1>${esc(titulo)}</h1>
        <p class="muted small" style="margin:0 0 14px">${backend.isDemo ? 'Modo demonstração — dados salvos neste navegador.' : 'Entre com sua conta para sincronizar a mesa.'}</p>
        <div class="pill-tabs">
          <button class="${modo === 'entrar' ? 'on' : ''}" data-m="entrar">Entrar</button>
          <button class="${modo === 'criar' ? 'on' : ''}" data-m="criar">Criar conta</button>
        </div>
        <form id="auth-form">
          ${modo === 'criar' ? '<div class="field"><label>Nome</label><input name="nome" required autocomplete="name"></div>' : ''}
          <div class="field"><label>E-mail</label><input name="email" type="email" required autocomplete="email"></div>
          <div class="field"><label>Senha</label><input name="senha" type="password" required minlength="4" autocomplete="current-password"></div>
          <button class="btn primary block" type="submit">${modo === 'entrar' ? 'Entrar' : 'Criar e entrar'}</button>
        </form>
        ${backend.canReset && modo === 'entrar' ? '<div class="center" style="margin-top:10px"><button class="btn ghost sm" id="esqueci">Esqueci minha senha</button></div>' : ''}
        ${backend.mode === 'local' && !backend.isDemo ? '<div class="sep"></div><p class="small muted">Sem nuvem configurada: use o modo demo.</p><a class="btn block" href="?demo=1">Abrir modo demo</a>' : ''}
        ${backend.listarUsuariosDemo ? `<div class="sep"></div><label>Alternar usuário (demo)</label><div class="row">${backend.listarUsuariosDemo().map(u => `<button class="btn sm" data-user="${esc(u.uid)}">${esc(u.nome)}</button>`).join('')}</div>` : ''}
      </div>
    </div>`;
    root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { modo = b.dataset.m; pintar(); });
    root.querySelectorAll('[data-user]').forEach(b => b.onclick = () => { backend.trocarUsuario(b.dataset.user); toast('Usuário alterado.'); });
    root.querySelector('#auth-form').onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      const email = f.email.value.trim(), senha = f.senha.value;
      try {
        const u = modo === 'criar' ? await backend.signUp(email, senha, f.nome.value.trim()) : await backend.signIn(email, senha);
        aoEntrar(u);
      } catch (err) { toast(err.message || 'Não foi possível entrar.', 'err'); }
    };
    const esq = root.querySelector('#esqueci');
    if (esq) esq.onclick = async () => {
      const email = prompt('Seu e-mail cadastrado:');
      if (!email) return;
      try { await backend.resetPassword(email.trim()); toast('Link de recuperação enviado.'); }
      catch (err) { toast(err.message || 'Erro ao enviar.', 'err'); }
    };
  };
  pintar();
}
