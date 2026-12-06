/* DMRead – Armazenamento local (IndexedDB).
   'b' = dados leves do livro (título, capa, progresso, favoritos): rápido de gravar e de listar.
   'c' = conteúdo pesado (texto e imagens): só é lido ao abrir o livro. */
const dbp=new Promise((ok,no)=>{try{const q=indexedDB.open('leitor',2);
  q.onupgradeneeded=()=>{const d=q.result;['b','c'].forEach(n=>{if(!d.objectStoreNames.contains(n))d.createObjectStore(n,{keyPath:'id'})})};
  q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}catch(e){no(e)}});
const tx=async(stores,m,f)=>{const d=await dbp,ss=[].concat(stores);return new Promise((ok,no)=>{const t=d.transaction(ss,m),r=f(...ss.map(s=>t.objectStore(s)));t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>no(t.error)})};
const strip=b=>{const m={...b};delete m.blocks;return m};
const put=b=>{b.u=Date.now();try{Cloud.queueState(b)}catch(e){}return tx('b','readwrite',s=>s.put(strip(b)))};
const putContent=b=>tx('c','readwrite',s=>s.put({id:b.id,blocks:b.blocks}));
const all=()=>tx('b','readonly',s=>s.getAll());
const getContent=id=>tx('c','readonly',s=>s.get(id));
const del=id=>tx(['b','c'],'readwrite',(sb,sc)=>{sb.delete(id);sc.delete(id)});
async function ensureContent(b){if(b.blocks)return b;const c=await getContent(b.id);b.blocks=c&&c.blocks;return b}
