// Backend Firebase (Auth + Firestore, SDK compat carregado no HTML).
// Configuração: defina window.FIREBASE_CONFIG antes de carregar este arquivo,
// ou edite CONFIG_STUB abaixo com as credenciais do seu projeto.
import { coinsToCopper, priceToCopper, uid } from '../core/rules.js';

const CONFIG_STUB = {
  apiKey: '', authDomain: '', projectId: '', storageBucket: '', messagingSenderId: '', appId: ''
};

const clean = (v) => {
  if (v === undefined) return null;
  if (Array.isArray(v)) return v.map(clean);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, clean(x)]));
  return v;
};

function randomCode() {
  const b = () => Math.random().toString(36).replace(/[^a-z0-9]/g, '').toUpperCase().slice(0, 3).padEnd(3, 'X');
  return b() + '-' + b();
}

export function makeFirebaseBackend(config) {
  const cfg = config || window.FIREBASE_CONFIG || CONFIG_STUB;
  if (!cfg || !cfg.apiKey || !cfg.projectId) throw new Error('Firebase não configurado.');
  if (!window.firebase?.apps?.length) window.firebase.initializeApp(cfg);
  const auth = window.firebase.auth();
  const db = window.firebase.firestore();
  const col = (n) => db.collection(n);
  const doc = (path) => db.doc(path);

  const api = {
    mode: 'firebase',
    canReset: true,
    isDemo: false,
    init() {
      auth.setPersistence(window.firebase.auth.Auth.Persistence.LOCAL).catch(() => {});
      return Promise.resolve();
    },
    currentUser() {
      const u = auth.currentUser;
      return u ? { uid: u.uid, email: u.email, nome: u.displayName || (u.email || '').split('@')[0] } : null;
    },
    onAuth(cb) {
      return auth.onAuthStateChanged(u => cb(u ? { uid: u.uid, email: u.email, nome: u.displayName || (u.email || '').split('@')[0] } : null));
    },
    async signUp(email, senha, nome) {
      const cred = await auth.createUserWithEmailAndPassword(email, senha);
      await cred.user.updateProfile({ displayName: nome });
      return { uid: cred.user.uid, email, nome };
    },
    signIn(email, senha) { return auth.signInWithEmailAndPassword(email, senha).then(c => c.user); },
    signOut() { return auth.signOut(); },
    resetPassword(email) { return auth.sendPasswordResetEmail(email); },

    onCharacters(userUid, cb) {
      return col('characters').where('ownerUid', '==', userUid).onSnapshot(s => cb(s.docs.map(d => ({ id: d.id, ...d.data() }))));
    },
    setCharacter(char) { return doc('characters/' + char.id).set(clean(char), { merge: true }); },
    removeCharacter(id) { return doc('characters/' + id).delete(); },
    getCharacter(id) { return doc('characters/' + id).get().then(d => d.exists ? { id: d.id, ...d.data() } : null); },

    onCampaigns(userUid, cb) {
      return col('campaigns').onSnapshot(s => cb(s.docs.map(d => ({ id: d.id, ...d.data() })).filter(c => c.dmUid === userUid || c.members?.[userUid])));
    },
    getCampaignByCode(codigo) {
      const c = String(codigo || '').trim().toUpperCase();
      return col('campaigns').where('codigo', '==', c).get().then(s => s.empty ? null : { id: s.docs[0].id, ...s.docs[0].data() });
    },
    async createCampaign(nome, userUid) {
      const id = 'c-' + uid();
      const camp = { id, nome: nome || 'Nova Campanha', codigo: randomCode(), dmUid: userUid, members: {}, criadoEm: Date.now() };
      await doc('campaigns/' + id).set(camp);
      await Promise.all([
        doc(`dmdocs/${id}:notas`).set({ texto: '' }),
        doc(`dmdocs/${id}:itens`).set({ itens: [] }),
        doc(`dmdocs/${id}:sessao`).set({ titulo: '', data: new Date().toISOString().slice(0, 10), objetivo: '', blocos: [], pendencias: [], recompensas: '', proxima: '' }),
        doc(`campaigns/${id}/combat/estado`).set({ ordem: [], rodada: 0, turno: 0, ativo: false })
      ]);
      return camp;
    },
    async joinCampaign(codigo, charId, userUid) {
      const camp = await this.getCampaignByCode(codigo);
      if (!camp) throw new Error('Código de mesa não encontrado.');
      await doc('campaigns/' + camp.id).set({ members: { [userUid]: true } }, { merge: true });
      if (charId) {
        const ch = await this.getCharacter(charId);
        if (ch) await this.setCharacter({ ...ch, campaignId: camp.id, campaignName: camp.nome });
      }
      return camp;
    },
    setCampaign(campId, patch) { return doc('campaigns/' + campId).set(clean(patch), { merge: true }); },

    onCampaignData(campId, cb) {
      const cache = { campaign: null, players: [], combat: { ordem: [], rodada: 0, turno: 0, ativo: false }, npcs: [], maps: [], music: [], dmdocs: { notas: { texto: '' }, itens: { itens: [] }, sessao: {} } };
      const unsubs = [col('characters').where('campaignId', '==', campId).onSnapshot(s => {
        cache.players = s.docs.map(d => ({ id: d.id, ...d.data() }));
        cb({ ...cache });
      })];
      const push = () => cb({ ...cache });
      unsubs.push(doc('campaigns/' + campId).onSnapshot(d => { cache.campaign = d.exists ? { id: d.id, ...d.data() } : null; cache.npcs = cache.campaign?.npcs || []; cache.maps = cache.campaign?.maps || []; cache.music = cache.campaign?.music || []; push(); }));
      unsubs.push(doc(`campaigns/${campId}/combat/estado`).onSnapshot(d => { cache.combat = d.exists ? d.data() : cache.combat; push(); }));
      ['notas', 'itens', 'sessao'].forEach(nome => unsubs.push(doc(`dmdocs/${campId}:${nome}`).onSnapshot(d => { cache.dmdocs[nome] = d.exists ? d.data() : {}; push(); })));
      return () => unsubs.forEach(u => u());
    },
    setDMDoc(campId, nome, data) { return doc(`dmdocs/${campId}:${nome}`).set(clean(data), { merge: true }); },
    async setNPC(campId, npc) {
      const ref = doc('campaigns/' + campId);
      return db.runTransaction(async tx => {
        const snap = await tx.get(ref);
        const list = snap.data()?.npcs || [];
        const i = list.findIndex(x => x.id === npc.id);
        if (i >= 0) list[i] = npc; else list.push(npc);
        tx.set(ref, { npcs: clean(list) }, { merge: true });
      });
    },
    async removeNPC(campId, id) {
      const ref = doc('campaigns/' + campId);
      return db.runTransaction(async tx => {
        const snap = await tx.get(ref);
        tx.set(ref, { npcs: clean((snap.data()?.npcs || []).filter(x => x.id !== id)) }, { merge: true });
      });
    },
    setCombat(campId, dados) { return doc(`campaigns/${campId}/combat/estado`).set(clean(dados), { merge: true }); },
    setMaps(campId, maps) { return this.setCampaign(campId, { maps: clean(maps) }); },
    setMusic(campId, tracks) { return this.setCampaign(campId, { music: clean(tracks) }); },

    async chargeCoins(campId, charId, preco, moeda = 'po') {
      return db.runTransaction(async tx => {
        const ref = doc('characters/' + charId);
        const snap = await tx.get(ref);
        if (!snap.exists) return { ok: false, motivo: 'Personagem não encontrado.' };
        const char = snap.data();
        const custo = priceToCopper(preco, moeda);
        const tem = coinsToCopper(char.coins);
        if (tem < custo) return { ok: false, motivo: 'Fundos insuficientes.' };
        let resto = tem - custo;
        const vals = { pl: 1000, po: 100, pe: 50, pp: 10, pc: 1 };
        const troco = {};
        for (const m of ['pl', 'po', 'pe', 'pp', 'pc']) { troco[m] = Math.floor(resto / vals[m]); resto -= troco[m] * vals[m]; }
        tx.set(ref, { coins: troco }, { merge: true });
        return { ok: true, troco, pago: custo };
      });
    },
    async deliverItem(campId, charId, item, preco = 0, moeda = 'po') {
      let troco = null;
      if (Number(preco) > 0) {
        const res = await this.chargeCoins(campId, charId, preco, moeda);
        if (!res.ok) return res;
        troco = res.troco;
      }
      return db.runTransaction(async tx => {
        const ref = doc('characters/' + charId);
        const snap = await tx.get(ref);
        if (!snap.exists) return { ok: false, motivo: 'Personagem não encontrado.' };
        const copia = { ...JSON.parse(JSON.stringify(item)), uid: uid(), equipado: false, sintonizado: false };
        tx.set(ref, { inventory: [...(snap.data().inventory || []), copia] }, { merge: true });
        return { ok: true, item: copia, troco };
      });
    },
    getCompendium() { return doc('config/compendio').get().then(d => d.exists ? d.data() : {}); },
    importCompendium(obj) { return doc('config/compendio').set(clean(obj)); },
    getCatalogo() { return doc('config/catalogo').get().then(d => d.exists ? (d.data().itens || []) : []); },
    setCatalogo(list) { return doc('config/catalogo').set({ itens: clean(list) }); }
  };
  return api;
}
