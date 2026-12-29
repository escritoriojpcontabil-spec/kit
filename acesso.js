/* Login do administrador e ligação com o Firestore.
   O cadastro fica em tributos/kit/empresas, área que as regras do banco liberam só para o e-mail do administrador. */
import { config } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, setPersistence, browserSessionPersistence } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, collection, doc, getDocs, limit, query, setDoc, deleteDoc, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const $ = i => document.getElementById(i), app = initializeApp(config), auth = getAuth(app), fs = getFirestore(app), BASE = 'tributos/kit/';
const diz = t => { $('lmsg').textContent = t; };
const db = {
  collection: c => ({ onSnapshot: (ok, erro) => onSnapshot(collection(fs, BASE + c), ok, erro) }),
  doc: p => ({ set: v => setDoc(doc(fs, BASE + p), v), delete: () => deleteDoc(doc(fs, BASE + p)) })
};
const downloads = { async save({ filename, data }) { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); } };
const limpaLocal = () => { try { localStorage.removeItem('jpkit'); } catch (e) {} };
let aberto = false;

onAuthStateChanged(auth, async u => {
  if (!u) { if (aberto) { limpaLocal(); location.reload(); } else { diz(''); $('lform').hidden = false; } return; }
  diz('Verificando o acesso...');
  try {
    await getDocs(query(collection(fs, BASE + 'empresas'), limit(1)));
    aberto = true; document.documentElement.classList.remove('fechado'); window.jpLibera({ db, downloads });
  } catch (e) {
    await signOut(auth); $('lform').hidden = false;
    diz(e.code === 'permission-denied' ? 'Este usuário não tem acesso ao sistema.' : 'Não foi possível falar com o banco de dados. Confira a internet e tente de novo.');
  }
});
$('lform').addEventListener('submit', async e => {
  e.preventDefault(); $('lent').disabled = true; diz('Entrando...');
  try { await setPersistence(auth, browserSessionPersistence); await signInWithEmailAndPassword(auth, $('lemail').value.trim(), $('lsenha').value); }
  catch (x) { diz(x.code === 'auth/too-many-requests' ? 'Muitas tentativas. Aguarde alguns minutos.' : x.code === 'auth/network-request-failed' ? 'Sem conexão com a internet.' : /invalid-credential|wrong-password|user-not-found|invalid-email/.test(x.code) ? 'E-mail ou senha incorretos.' : 'O login não respondeu (' + (x.code || 'erro') + '). Avise quem cuida do sistema.'); }
  $('lsenha').value = ''; $('lent').disabled = false;
});
$('lesq').addEventListener('click', async () => {
  const m = $('lemail').value.trim(); if (!m) { diz('Digite o seu e-mail e clique de novo em Esqueci a senha.'); $('lemail').focus(); return; }
  try { await sendPasswordResetEmail(auth, m); } catch (e) { if (!/user-not-found/.test(e.code)) { diz(e.code === 'auth/invalid-email' ? 'E-mail inválido.' : 'Não foi possível enviar o e-mail (' + (e.code || 'erro') + ').'); return; } }
  diz('Se este e-mail estiver cadastrado, você vai receber um link para criar outra senha.');
});
$('sair').addEventListener('click', () => signOut(auth));
