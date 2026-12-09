/* DMRead – Armazenamento local (IndexedDB).
   'b' = dados leves do livro (título, capa, progresso, favoritos): rápido de gravar e de listar.
   'c' = conteúdo pesado (texto e imagens): só é lido ao abrir o livro.
   'u' = dados do utilizador por documento (chave = SHA-256): trechos, notas, marcadores e posição. Apagar o livro NÃO os apaga. */
const dbp=new Promise((ok,no)=>{try{const q=indexedDB.open('leitor',3);
  q.onupgradeneeded=()=>{const d=q.result;[['b','id'],['c','id'],['u','key']].forEach(([n,k])=>{if(!d.objectStoreNames.contains(n))d.createObjectStore(n,{keyPath:k})})};
  q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}catch(e){no(e)}});
const tx=async(stores,m,f)=>{const d=await dbp,ss=[].concat(stores);return new Promise((ok,no)=>{const t=d.transaction(ss,m),r=f(...ss.map(s=>t.objectStore(s)));t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>no(t.error)})};
const strip=b=>{const m={...b};delete m.blocks;return m};
const userKey=b=>b.hash||'id:'+b.id;
const userRec=b=>({key:userKey(b),hash:b.hash||'',title:b.title,fav:b.fav||[],marks:b.marks||[],pos:b.pos||0,n:b.n||0,
  ps:((b.blocks&&b.blocks[b.pos]&&b.blocks[b.pos].t)||'').slice(0,80),t:Date.now()});
const sameRec=(o,r)=>JSON.stringify([o.fav,o.marks,o.pos])===JSON.stringify([r.fav,r.marks,r.pos]);
/* só grava (e só atualiza a data) se algo mudou: evita sobrepor dados mais recentes vindos de outro aparelho */
const putUser=async b=>{const r=userRec(b),o=await getUser(r.key);if(o&&sameRec(o,r))return;return tx('u','readwrite',s=>s.put(r))};
const getUser=k=>tx('u','readonly',s=>s.get(k));
const allUsers=()=>tx('u','readonly',s=>s.getAll());
const put=b=>{b.u=Date.now();try{Cloud.queueState(b)}catch(e){}return Promise.all([tx('b','readwrite',s=>s.put(strip(b))),putUser(b)])};
const putContent=b=>tx('c','readwrite',s=>s.put({id:b.id,blocks:b.blocks}));
const all=()=>tx('b','readonly',s=>s.getAll());
const getContent=id=>tx('c','readonly',s=>s.get(id));
const del=id=>tx(['b','c'],'readwrite',(sb,sc)=>{sb.delete(id);sc.delete(id)});
async function ensureContent(b){if(b.blocks)return b;const c=await getContent(b.id);b.blocks=c&&c.blocks;return b}
