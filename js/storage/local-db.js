/* DMRead – Armazenamento local (IndexedDB) */
/* armazenamento */
const dbp=new Promise((ok,no)=>{try{const q=indexedDB.open('leitor',1);q.onupgradeneeded=()=>q.result.createObjectStore('b',{keyPath:'id'});q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}catch(e){no(e)}});
const tx=async(m,f)=>{const d=await dbp;return new Promise((ok,no)=>{const t=d.transaction('b',m);const r=f(t.objectStore('b'));t.oncomplete=()=>ok(r.result);t.onerror=()=>no(t.error)})};
const put=b=>{b.u=Date.now();try{Cloud.queueState(b)}catch(e){}return tx('readwrite',s=>s.put(b))},all=()=>tx('readonly',s=>s.getAll()),del=id=>tx('readwrite',s=>s.delete(id));
