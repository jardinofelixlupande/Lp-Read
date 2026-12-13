/* LPRead – testes das regras do Firestore no EMULADOR OFICIAL do Firebase.
   (Ainda não foram executados no ambiente em que o projeto foi preparado: não havia o emulador. Execute-os antes de publicar as regras.)
   Como correr (na pasta firebase/):
     npm i -D @firebase/rules-unit-testing firebase firebase-tools
     npx firebase emulators:exec --only firestore "node tests/firestore.rules.test.js"                                                      */
const fs = require('fs'), path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, setDoc, updateDoc, getDoc, deleteDoc, serverTimestamp, Bytes, FieldPath, deleteField } = require('firebase/firestore');
let ok = 0, bad = 0;
const t = async (name, fn) => { try { await fn(); ok++; console.log('  ok   ' + name); } catch (e) { bad++; console.log('  FAIL ' + name + '\n       ' + String(e && e.message || e).split('\n')[0]); } };
(async () => {
  const env = await initializeTestEnvironment({ projectId: 'lpread-rules-test', firestore: { rules: fs.readFileSync(path.join(__dirname, '../firestore.rules'), 'utf8') } });
  const db = uid => env.authenticatedContext(uid).firestore(), anon = env.unauthenticatedContext().firestore();
  const A = db('alice'), B = db('bob');
  const reg = (d, uid = 'alice') => doc(d, 'users', uid, 'meta', 'cloud');
  const entry = n => ({ t: 'Livro ' + n, n: 10, h: 'h' + n, p: 1, z: 100, e: 'gz', s: 2, u: 1, st: 'ok' });
  const bytes = n => Bytes.fromUint8Array(new Uint8Array(n));
  await env.clearFirestore();

  await t('anónimos e outros utilizadores não leem nem escrevem', async () => {
    await assertFails(getDoc(doc(anon, 'users', 'alice', 'meta', 'settings')));
    await assertFails(setDoc(doc(B, 'users', 'alice', 'data', 'k1'), { key: 'k1', fav: [], t: 1 }));
    await assertFails(getDoc(doc(B, 'users', 'alice', 'data', 'k1')));
  });
  await t('definições: campos conhecidos passam, campo desconhecido não', async () => {
    await assertSucceeds(setDoc(doc(A, 'users', 'alice', 'meta', 'settings'), { v: 2, st: 5, theme: 'dark', sz: 20, vocab: [], ts: serverTimestamp() }));
    await assertFails(setDoc(doc(A, 'users', 'alice', 'meta', 'settings'), { v: 2, st: 5, evil: 'x' }));
  });
  await t('dados de um livro: formato novo e antigo passam; campo desconhecido não; chave inválida não', async () => {
    await assertSucceeds(setDoc(doc(A, 'users', 'alice', 'data', 'abc123'), { v: 2, key: 'abc123', hash: 'abc123', title: 'T', fav: [{ id: 'f1', i: 1, a: 0, b: 3, s: 'abc', t: 1 }], marks: [], pos: 3, ps: '', pt: 1, n: 10, t: 2, del: {}, ts: serverTimestamp() }));
    await assertSucceeds(setDoc(doc(A, 'users', 'alice', 'data', 'id:b1700000000'), { key: 'id:b1700000000', hash: '', title: 'T', fav: [], marks: [], pos: 0, n: 1, ps: '', t: 1 }));
    await assertFails(setDoc(doc(A, 'users', 'alice', 'data', 'abc123'), { key: 'abc123', evil: 1 }));
    await assertFails(setDoc(doc(A, 'users', 'alice', 'data', 'a b'), { key: 'a b', fav: [] }));
  });
  await t('registo de livros: 1.º a 5.º livro passam (um de cada vez)', async () => {
    await assertSucceeds(setDoc(reg(A), { v: 2, books: { k1: entry(1) }, ts: serverTimestamp() }));
    for (const n of [2, 3, 4, 5]) await assertSucceeds(updateDoc(reg(A), new FieldPath('books', 'k' + n), entry(n), 'ts', serverTimestamp()));
  });
  await t('6.º livro é recusado pelo servidor', async () => {
    await assertFails(updateDoc(reg(A), new FieldPath('books', 'k6'), entry(6), 'ts', serverTimestamp()));
  });
  await t('escrita cega que troca o registo inteiro (estado desatualizado) é recusada', async () => {
    await assertFails(setDoc(reg(A), { v: 2, books: { k1: entry(1), x: entry(9) }, ts: serverTimestamp() }));
    await assertFails(setDoc(reg(A), { v: 2, books: {}, ts: serverTimestamp() }));
  });
  await t('mudar o estado de um livro existente passa; remover um passa (e depois já cabe outro)', async () => {
    await assertSucceeds(updateDoc(reg(A), new FieldPath('books', 'k1', 'st'), 'del', 'ts', serverTimestamp()));
    await assertSucceeds(updateDoc(reg(A), new FieldPath('books', 'k1'), deleteField(), 'ts', serverTimestamp()));
    await assertSucceeds(updateDoc(reg(A), new FieldPath('books', 'k6'), entry(6), 'ts', serverTimestamp()));
  });
  await t('remover DOIS livros de uma vez (ou trocar um por outro) é recusado', async () => {
    await assertFails(updateDoc(reg(A), new FieldPath('books', 'k2'), deleteField(), new FieldPath('books', 'k3'), deleteField()));
    await assertFails(updateDoc(reg(A), new FieldPath('books', 'k2'), deleteField(), new FieldPath('books', 'k7'), entry(7)));
  });
  await t('o registo não se pode apagar', async () => { await assertFails(deleteDoc(reg(A))); });
  await t('partes: só para livros registados, índice 0-7, só {i,d}, ≤ 800 000 bytes', async () => {
    await assertSucceeds(setDoc(doc(A, 'users', 'alice', 'parts', 'k2__0000'), { i: 0, d: bytes(1000) }));
    await assertSucceeds(setDoc(doc(A, 'users', 'alice', 'parts', 'k2__0007'), { i: 7, d: bytes(10) }));
    await assertFails(setDoc(doc(A, 'users', 'alice', 'parts', 'naoregistado__0000'), { i: 0, d: bytes(10) }));
    await assertFails(setDoc(doc(A, 'users', 'alice', 'parts', 'k2__0008'), { i: 8, d: bytes(10) }));
    await assertFails(setDoc(doc(A, 'users', 'alice', 'parts', 'k2__0001'), { i: 1, d: bytes(10), x: 1 }));
    await assertFails(setDoc(doc(A, 'users', 'alice', 'parts', 'k2__0001'), { i: 1, d: bytes(850000) }));
    await assertFails(setDoc(doc(A, 'users', 'alice', 'parts', 'k2__0001'), { i: 1, d: 'texto' }));
    await assertSucceeds(deleteDoc(doc(A, 'users', 'alice', 'parts', 'k2__0000')));
  });
  await t('formato antigo (books/): lê-se e apaga-se, já não se escreve', async () => {
    await env.withSecurityRulesDisabled(async c => { await setDoc(doc(c.firestore(), 'users', 'alice', 'books', 'velho'), { title: 'V', parts: 1, t: 1 }); });
    await assertSucceeds(getDoc(doc(A, 'users', 'alice', 'books', 'velho')));
    await assertFails(setDoc(doc(A, 'users', 'alice', 'books', 'novo'), { title: 'N' }));
    await assertSucceeds(deleteDoc(doc(A, 'users', 'alice', 'books', 'velho')));
  });
  await t('conta antiga com 7 livros: o registo cria-se com 7, não cresce, mas pode encolher', async () => {
    const books = {}; for (let i = 1; i <= 7; i++) books['L' + i] = entry(i);
    await assertSucceeds(setDoc(reg(B, 'bob'), { v: 2, books, ts: serverTimestamp() }));
    await assertFails(updateDoc(reg(B, 'bob'), new FieldPath('books', 'L8'), entry(8), 'ts', serverTimestamp()));
    await assertSucceeds(updateDoc(reg(B, 'bob'), new FieldPath('books', 'L1'), deleteField(), 'ts', serverTimestamp()));
    const many = {}; for (let i = 1; i <= 51; i++) many['M' + i] = entry(i);
    await assertFails(setDoc(reg(db('carol'), 'carol'), { v: 2, books: many, ts: serverTimestamp() }));
  });
  await env.cleanup();
  console.log(bad ? `\n${bad} FALHAS (${ok} ok)` : `\nTODOS OS ${ok} TESTES DAS REGRAS PASSARAM`);
  process.exit(bad ? 1 : 0);
})();
