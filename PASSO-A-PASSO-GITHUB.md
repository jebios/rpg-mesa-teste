# Passo a passo — subir o RPG Mesa para o GitHub

Arquivo de partida: `rpg-mesa.zip` (na pasta `/home/jeronimo/Documentos/Projeto Padrão/`).
O site é publicado da **raiz** do repositório pelo GitHub Pages.

---

## 1. Preparar os arquivos

1. Crie uma pasta nova, por exemplo `rpg-mesa`.
2. Extraia `rpg-mesa.zip` **dentro** dessa pasta.
3. Confira que na raiz dela existem:
   - `index.html`, `grimorio.html`, `escudo.html`
   - pasta `assets/` (arquivos `-v2`)
   - pastas `data/`, `icons/`, `public/`, `src/`, `tests/`, `tools/`
   - `manifest.webmanifest`, `sw.js`, `firestore.rules`, `package.json`

> Se o repositório **já tem uma versão antiga** publicada, apague os arquivos antigos de `assets/` (por exemplo `*-v1.*`) e substitua tudo pelos do zip. Não deixe versões misturadas.

---

## 2. Criar o repositório no GitHub

1. Acesse https://github.com → **New repository**.
2. Nome: `rpg-mesa` (ou o nome que você já usa).
3. Deixe **Public** (necessário para GitHub Pages gratuito), **sem** README/licença/.gitignore (evita conflito na primeira subida).
4. Clique em **Create repository**.

---

## 3A. Subir pelo site (sem terminal — mais simples)

1. Na página do repositório recém-criado, clique em **uploading an existing file**.
2. Arraste **todos os arquivos e pastas** extraídos do zip para a área de upload (selecione o conteúdo da pasta, não a pasta vazia).
3. Aguarde o carregamento e clique em **Commit changes**.

---

## 3B. Subir pelo terminal (se já tem git configurado)

Abra o terminal na pasta extraída e rode:

```bash
git init
git add .
git commit -m "RPG Mesa: Grimório do Aventureiro + Escudo do Mestre (D&D 2024)"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/rpg-mesa.git
git push -u origin main
```

Se o repositório **já existe** com arquivos antigos:

```bash
cd pasta-do-repo
# copie todo o conteúdo do zip para cá, sobrescrevendo
git add -A
git commit -m "Atualiza RPG Mesa para v2"
git push origin main
```

---

## 4. Ativar o GitHub Pages

1. No repositório, vá em **Settings → Pages**.
2. Em **Build and deployment**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main`
   - **Folder:** `/ (root)`
3. Clique em **Save**.
4. Aguarde 1–2 minutos e abra:
   - `https://SEU-USUARIO.github.io/rpg-mesa/index.html`
   - `https://SEU-USUARIO.github.io/rpg-mesa/grimorio.html?demo=1`
   - `https://SEU-USUARIO.github.io/rpg-mesa/escudo.html?demo=1`

Se aparecer "404" ou tela "Carregando…", confira se os arquivos `-v2` estão em `assets/` e se `assets/version.txt` contém `2`.

---

## 5. Testar no celular / tablet

1. Abra `.../grimorio.html?demo=1` no celular.
2. Crie um personagem, mexa em PV, itens e anotações.
3. Abra `.../escudo.html?demo=1`, crie uma sala e use o código no Grimório.
4. No navegador, use **Adicionar à tela inicial** / **Instalar app** (PWA).

> No modo demo os dados ficam só no navegador de cada aparelho. Para sincronizar entre aparelhos, configure o Firebase (passo 6).

---

## 6. Configurar o Firebase (sincronização entre os dois sites)

1. Acesse https://console.firebase.google.com → **Adicionar projeto**.
2. No projeto, habilite:
   - **Authentication → Sign-in method → E-mail/senha → Ativar**
   - **Firestore Database → Criar banco de dados** (modo produção; as regras do app serão aplicadas no passo 4)
3. Em **Configurações do projeto → Seus apps → Registrar app web**, copie o objeto `firebaseConfig`.
4. Edite **os dois arquivos** `grimorio.html` e `escudo.html`, substituindo o bloco vazio:

```js
window.FIREBASE_CONFIG = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  storageBucket: "...",
  messagingSenderId: "...",
  appId: "..."
};
```

5. No **Firestore → Regras**, cole o conteúdo de `firestore.rules` e clique em **Publicar**.
6. Faça commit e push dos dois HTMLs:

```bash
git add grimorio.html escudo.html
git commit -m "Configura Firebase"
git push origin main
```

7. Abra `grimorio.html` e `escudo.html` **sem** `?demo=1`, crie uma conta de Mestre no Escudo e uma conta de jogador no Grimório, e entre na mesa pelo código da sala.

---

## 7. Como atualizar depois

Sempre que alterar JS/CSS em `src/`, rode na pasta do projeto:

```bash
python3 tools/build.py --bump
```

Isso gera `assets/*-vN+1.*` e atualiza automaticamente os `<link>`/`<script>` dos HTMLs e os imports entre os arquivos de `assets/` (evita cache do navegador). Depois copie **os 2 HTMLs + pasta `assets/`** para o repo, faça commit e push.

---

## Checklist rápido

- [ ] Zip extraído na raiz do repo (sem versões antigas em `assets/`)
- [ ] Commit e push feitos
- [ ] GitHub Pages ativo em `main` / `/ (root)`
- [ ] `grimorio.html?demo=1` e `escudo.html?demo=1` abrem no celular
- [ ] (Opcional) Firebase configurado nos 2 HTMLs e `firestore.rules` publicado
- [ ] Teste de sincronização entre 2 aparelhos com o código da sala
