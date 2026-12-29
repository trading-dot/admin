// tiruan Firebase untuk uji tampilan: tidak ada jaringan, tidak ada data asli
const g = window.top.__uji ||= { docs: {}, dengar: [], log: [] };
const user = { uid: 'uji', email: 'contoh@admin', getIdToken: async () => 'x' };
const auth = { currentUser: user };
export const initializeApp = (c, n) => ({ name: n || '[DEFAULT]' }), getApps = () => [], getApp = () => ({});
export const getAuth = () => auth, onAuthStateChanged = (a, f) => { setTimeout(() => f(user), 50); return () => {}; };
export const signOut = async () => {}, signInWithEmailAndPassword = async () => ({ user }), createUserWithEmailAndPassword = signInWithEmailAndPassword, signInWithPopup = signInWithEmailAndPassword, signInWithCredential = signInWithEmailAndPassword, sendPasswordResetEmail = signOut;
export class GoogleAuthProvider { static credentialFromResult() { return null; } }
export class Timestamp { static now() { return new Date(); } static fromDate(d) { return d; } }
export const getFirestore = () => ({}), collection = (d, ...p) => ({ kol: p.join('/') }), doc = (d, ...p) => ({ jalur: p.join('/') });
export const query = c => c, orderBy = () => 0, where = () => 0, limit = () => 0, deleteField = () => null, arrayUnion = (...a) => a, serverTimestamp = () => new Date();
const snap = r => r.jalur ? { id: r.jalur, exists: () => r.jalur in g.docs, data: () => g.docs[r.jalur], metadata: { fromCache: false } } : { docs: [], empty: true, size: 0, forEach() {}, docChanges: () => [] };
export const getDoc = async r => snap(r), getDocs = async r => snap(r), getCountFromServer = async () => ({ data: () => ({ count: 0 }) });
export const onSnapshot = (r, f, e) => { if (new URLSearchParams(top.location.search).get('gagal') && r.jalur === 'settings/tema') { setTimeout(() => e({ code: 'unavailable' }), 60); return () => {}; } g.dengar.push([r, f]); setTimeout(() => f(snap(r)), 60); return () => {}; };
export const setDoc = async (r, d) => { g.log.push(['setDoc', r.jalur, JSON.stringify(d)]); top.document.title = JSON.stringify(g.log.at(-1)); if (new URLSearchParams(top.location.search).get('tolak')) throw Object.assign(new Error('x'), { code: 'permission-denied' }); await new Promise(s => setTimeout(s, 300)); g.docs[r.jalur] = d; g.dengar.filter(x => x[0].jalur === r.jalur).forEach(x => x[1](snap(r))); };
export const updateDoc = setDoc, addDoc = async () => ({ id: 'x' }), deleteDoc = async () => {}, runTransaction = async () => {}, writeBatch = () => ({ set() {}, update() {}, delete() {}, commit: async () => {} });
