// Saving for the web version. Two modes:
//   solo  - everything stays in this browser
//   party - everything is shared through Firebase, in parties/<party code>/<collection>/<id>
// The rest of the game uses: Store.data, init, set, del, uploadPhoto, deletePhoto, photoUrl.
const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const CHOICE_KEY = 'coffee-quest-choice', SOLO_KEY = 'coffee-quest-v1';
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const readChoice = () => { try { return JSON.parse(localStorage.getItem(CHOICE_KEY)) || null; } catch (e) { return null; } };
const choice = readChoice();                       // null | { mode: 'solo' } | { mode: 'party', code }

const Store = {
  mode: 'loading',
  data: { shops: {}, party: {}, visits: {}, boons: {}, unlocks: {}, battles: {} },
  onChange: () => {}, photos: {}, fs: null,
  draftKey: choice?.mode === 'party' ? '-party' : '',
  modeText: choice?.mode === 'party' ? 'You are in a shared party. Everyone with the party code sees the same game.' : 'You play alone. Progress is saved only in this browser, so make a backup sometimes.',
  errorText: 'The party did not load. Check the party code and your connection.',
  hasParty: () => !!(FIREBASE_CONFIG.projectId && FIREBASE_CONFIG.apiKey),

  init(onChange, onMode) {
    this.onChange = onChange;
    if (!choice) return;                            // the start screen is open (web.js)
    if (choice.mode === 'solo') {
      try { Object.assign(this.data, JSON.parse(localStorage.getItem(SOLO_KEY) || '{}')); } catch (e) {}
      this.mode = 'local'; onMode('local'); return onChange();
    }
    this.openParty(onMode).catch(() => onMode('error'));
  },

  async openParty(onMode) {
    const [{ initializeApp }, fs] = await Promise.all([import(FIREBASE_SDK + 'firebase-app.js'), import(FIREBASE_SDK + 'firebase-firestore.js')]);
    this.fs = fs;
    const app = initializeApp(FIREBASE_CONFIG);
    try { this.db = fs.initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); }
    catch (e) { this.db = fs.getFirestore(app); }
    if (window.FIREBASE_EMULATOR) fs.connectFirestoreEmulator(this.db, '127.0.0.1', window.FIREBASE_EMULATOR);
    const waiting = new Set(Object.keys(this.data));
    const ready = () => { if (!waiting.size && this.mode !== 'cloud') { this.mode = 'cloud'; clearTimeout(slow); onMode('cloud'); } };
    // With no signal, the copy on this phone is used after 8 seconds.
    const slow = setTimeout(() => {
      const some = Object.values(this.data).some(c => Object.keys(c).length);
      if (!some) return onMode('slow');
      waiting.clear(); ready();
    }, 8000);
    for (const name of Object.keys(this.data)) {
      fs.onSnapshot(fs.collection(this.db, 'parties', choice.code, name), { includeMetadataChanges: true }, snap => {
        const changed = snap.docChanges().length > 0;
        if (changed) { const next = {}; snap.forEach(d => { next[d.id] = d.data(); }); this.data[name] = next; }
        const done = !snap.metadata.fromCache && waiting.delete(name);
        if (done) ready();
        if (this.mode === 'cloud' && (changed || done)) this.onChange();
      }, () => { clearTimeout(slow); onMode('error'); });
    }
  },

  ref(name, id) { return this.fs.doc(this.db, 'parties', choice.code, name, id); },
  // With no signal, Firebase keeps the change on this phone and sends it later. So do not wait for ever.
  settle(job) {
    return Promise.race([job, new Promise(done => setTimeout(done, 5000))])
      .catch(e => { throw new Error(e.code === 'permission-denied' ? 'The party refused the change. Check the party code.' : 'That did not save. Try again.'); });
  },

  async set(name, id, doc) {
    if (this.mode === 'loading') throw new Error('Your saves are still loading. Try again in a moment.');
    if (this.mode === 'cloud') await this.settle(this.fs.setDoc(this.ref(name, id), doc));
    this.change(name, { ...this.data[name], [id]: doc });
  },
  async del(name, id) {
    if (this.mode === 'loading') throw new Error('Your saves are still loading. Try again in a moment.');
    if (this.mode === 'cloud') await this.settle(this.fs.deleteDoc(this.ref(name, id)));
    const next = { ...this.data[name] }; delete next[id];
    this.change(name, next);
  },
  change(name, next) {
    const before = this.data[name];
    this.data[name] = next;
    if (this.mode === 'local') {
      try { localStorage.setItem(SOLO_KEY, JSON.stringify(this.data)); }
      catch (e) { this.data[name] = before; throw new Error('This phone could not save. Its storage is full or blocked.'); }
    }
    this.onChange();
  },

  /* Photos. In a party, each photo is one document in "photos", made small enough for the database. */
  async shrink(dataUrl) {
    const img = new Image(); img.src = dataUrl; await img.decode();
    for (const [max, q] of [[1000, .75], [900, .65], [720, .6], [560, .55]]) {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const out = c.toDataURL('image/jpeg', q);
      if (out.length < 330000) return out;
    }
    throw new Error('That photo is too large.');
  },
  async uploadPhoto(dataUrl) {
    if (this.mode !== 'cloud') return dataUrl;
    const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), image = await this.shrink(dataUrl);
    await this.settle(this.fs.setDoc(this.ref('photos', id), { image }));
    this.photos[id] = image;
    return id;
  },
  deletePhoto(id) { if (this.mode === 'cloud' && /^\w+$/.test(id)) this.fs.deleteDoc(this.ref('photos', id)).catch(() => {}); },
  async getPhoto(id) {
    if (!this.photos[id]) this.photos[id] = (await this.fs.getDoc(this.ref('photos', id))).data()?.image || '';
    return this.photos[id];
  },
  // Shared photos load after the picture is on the page: see the observer below.
  photoUrl(ref) {
    if (/^data:image\/jpeg;base64,[\w+/=]+$/.test(ref || '')) return ref;
    return /^\w+$/.test(ref || '') && this.mode === 'cloud' ? BLANK + '#photo-' + ref : '';
  }
};
new MutationObserver(list => {
  for (const m of list) for (const n of m.addedNodes) if (n.querySelectorAll)
    for (const img of n.matches('img') ? [n] : n.querySelectorAll('img[src*="#photo-"]')) {
      const id = img.src.split('#photo-')[1];
      if (id) Store.getPhoto(id).then(u => { img.src = /^data:image\/jpeg;base64,/.test(u) ? u : 'missing.jpg'; }).catch(() => { img.src = 'missing.jpg'; });
    }
}).observe(document.documentElement, { childList: true, subtree: true });
