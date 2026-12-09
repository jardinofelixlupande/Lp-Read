/* DMRead – Nuvem OPCIONAL (Firebase: e-mail + palavra-passe, Firestore, plano gratuito).
   Sem conta tudo fica só neste aparelho. Com conta sincronizam-se trechos, notas, marcadores, posição de leitura, vocabulário e definições;
   os livros (PDF processado) só vão para a nuvem se o utilizador o ativar.
   users/{uid}/data/{documento} · users/{uid}/meta/settings · users/{uid}/books/{documento} · users/{uid}/parts/{documento__0000} */
const CLOUD_BASE='https://www.gstatic.com/firebasejs/13.4.0/firebase-';
const AUTH_MSG={'auth/invalid-email':'O e-mail não é válido.','auth/missing-email':'Escreva o seu e-mail.','auth/missing-password':'Escreva a palavra-passe.',
  'auth/weak-password':'A palavra-passe é fraca: use pelo menos 6 caracteres.','auth/email-already-in-use':'Já existe uma conta com este e-mail. Toque em «Entrar».',
  'auth/invalid-credential':'E-mail ou palavra-passe incorretos.','auth/wrong-password':'E-mail ou palavra-passe incorretos.','auth/user-not-found':'Não existe conta com este e-mail. Toque em «Criar conta gratuita».',
  'auth/too-many-requests':'Demasiadas tentativas. Aguarde um pouco e tente de novo.','auth/network-request-failed':'Sem ligação à internet. Tente de novo quando tiver rede.',
  'auth/operation-not-allowed':'O início de sessão por e-mail ainda não foi ativado no Firebase (Authentication → Método de início de sessão → E-mail/palavra-passe).'};
const authMsg=e=>(e&&AUTH_MSG[e.code])||(!navigator.onLine?'Sem ligação à internet.':'Não foi possível concluir ('+((e&&e.code)||(e&&e.message)||'erro')+').');
const cloudErr=e=>{const c=(e&&e.code)||'';
  return !navigator.onLine||/unavailable|network|offline/.test(c)?'Sem ligação à internet. Os dados ficam no aparelho e sincronizam depois.':
  /permission-denied/.test(c)?'A nuvem recusou o acesso. Falta criar o Firestore e publicar as regras (veja as instruções).':
  /resource-exhausted|quota/.test(c)?'O limite diário gratuito da nuvem foi atingido. Tente amanhã.':
  c==='cfg'?'A nuvem não está configurada.':'Falha ao sincronizar ('+(c||(e&&e.message)||'erro')+'). Toque em «Sincronizar agora» para tentar de novo.'};
/* qual dos dois registos é o mais recente (o último a alterar ganha) */
const mergeDir=(l,r)=>!l?'pull':!r?'push':(r.t||0)>(l.t||0)?'pull':(r.t||0)<(l.t||0)?'push':'same';
const mergeVocab=(a,b)=>{const m=new Map((a||[]).map(v=>[v.w,v]));(b||[]).forEach(v=>{if(!m.has(v.w))m.set(v.w,v)});return [...m.values()]};
const chunkStr=(s,n)=>{const o=[];let a=0;while(a<s.length){let e=Math.min(a+n,s.length);if(e<s.length){const c=s.charCodeAt(e);if(c>=0xDC00&&c<=0xDFFF)e--}o.push(s.slice(a,e));a=e}return o};
const SYNC_KEYS=['theme','ff','sz','lh','mr','bg','al','mode','dw','vocab','max','cloudBooks'];
async function mirrorBook(key,u){const b=(await all()).find(x=>userKey(x)===key);
  if(b){b.fav=u.fav||[];b.marks=u.marks||[];b.pos=u.pos||0;await tx('b','readwrite',s=>s.put(strip(b)))}
  if(cur&&userKey(cur)===key){cur.fav=u.fav||[];cur.marks=u.marks||[];renderFav();repaintAll()}}
const Cloud={user:null,F:null,busy:false,msg:'',dirty:new Set(),tm:{},cbooks:new Map(),
  ok(){return !!(window.FIREBASE_CONFIG&&window.FIREBASE_CONFIG.apiKey)},
  async load(){if(this.F)return this.F;if(!this.ok())throw Object.assign(new Error('cfg'),{code:'cfg'});
    const [app,auth,fs]=await Promise.all(['app','auth','firestore'].map(n=>import(CLOUD_BASE+n+'.js')));
    const a=app.initializeApp(window.FIREBASE_CONFIG);this.auth=auth.getAuth(a);this.db=fs.getFirestore(a);this.F={auth,fs};
    auth.onAuthStateChanged(this.auth,u=>{this.user=u;try{localStorage.setItem('cloudOn',u?'1':'')}catch(e){}this.ui();if(u)this.sync()});return this.F},
  init(){try{if(localStorage.getItem('cloudOn')==='1')this.load().catch(()=>{})}catch(e){}this.ui()},
  ui(){const e=$('#mi-acc');if(e)e.textContent=this.user?'Conta · '+this.user.email:'Conta e sincronização (opcional)';if(typeof accUi==='function')accUi()},
  async signIn(m,p){const F=await this.load();await F.auth.signInWithEmailAndPassword(this.auth,m,p)},
  async signUp(m,p){const F=await this.load();await F.auth.createUserWithEmailAndPassword(this.auth,m,p)},
  async reset(m){const F=await this.load();await F.auth.sendPasswordResetEmail(this.auth,m)},
  async signOut(){const F=await this.load();await F.auth.signOut(this.auth)},
  col(n){return this.F.fs.collection(this.db,'users',this.user.uid,n)},
  dref(n,id){return this.F.fs.doc(this.db,'users',this.user.uid,n,id)},
  async pushSettings(){const o={};SYNC_KEYS.forEach(k=>{if(S[k]!==undefined)o[k]=S[k]});o.st=S.st||Date.now();await this.F.fs.setDoc(this.dref('meta','settings'),JSON.parse(JSON.stringify(o)))},
  queueSettings(){if(!this.user||!this.F)return;clearTimeout(this.tm.s);this.tm.s=setTimeout(()=>this.pushSettings().catch(()=>{}),8000)},
  queueState(b){if(!this.user||!this.F)return;this.dirty.add(userKey(b));clearTimeout(this.tm.d);this.tm.d=setTimeout(()=>this.flush(),20000)},
  async flush(){if(!this.user||!this.F||!navigator.onLine||!this.dirty.size)return;
    for(const k of [...this.dirty]){const u=await getUser(k);if(!u){this.dirty.delete(k);continue}
      try{await this.F.fs.setDoc(this.dref('data',k),u);this.dirty.delete(k)}catch(e){this.msg=cloudErr(e);this.ui();return}}},
  async sync(manual){if(!this.user||this.busy)return;
    if(!navigator.onLine){this.msg='Sem internet. Os dados ficam no aparelho e sincronizam depois.';this.ui();return}
    this.busy=true;this.msg='A sincronizar…';this.ui();const fs=this.F.fs;
    try{
      const sd=await fs.getDoc(this.dref('meta','settings')),rs=sd.exists()?sd.data():null;
      if(rs&&(rs.st||0)>(S.st||0)){SYNC_KEYS.forEach(k=>{if(rs[k]!==undefined&&k!=='vocab')S[k]=rs[k]});S.vocab=mergeVocab(S.vocab,rs.vocab);S.st=rs.st;try{localStorage.setItem('S',JSON.stringify(S))}catch(e){}apply()}
      else await this.pushSettings();
      const snap=await fs.getDocs(this.col('data')),remote=new Map();snap.forEach(d=>remote.set(d.id,d.data()));
      const lm=new Map((await allUsers()).map(u=>[u.key,u]));
      for(const [k,r] of remote){const l=lm.get(k),dir=mergeDir(l,r);
        if(dir==='pull'){await tx('u','readwrite',s=>s.put({...r,key:k}));await mirrorBook(k,r)}
        else if(dir==='push')await fs.setDoc(this.dref('data',k),l)}
      for(const [k,l] of lm)if(!remote.has(k))await fs.setDoc(this.dref('data',k),l);
      this.cbooks=new Map();(await fs.getDocs(this.col('books'))).forEach(d=>this.cbooks.set(d.id,d.data()));
      if(S.cloudBooks)for(const b of await all())if(!this.cbooks.has(userKey(b)))await this.pushBook(await ensureContent(b));
      this.msg='Sincronizado às '+new Date().toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'});
      try{await renderLib()}catch(e){}if(typeof showPane==='function'&&!$('#lib').hidden)showPane(tab);
    }catch(e){console.error(e);this.msg=cloudErr(e)}
    this.busy=false;this.ui()},
  async pushBook(b){if(!S.cloudBooks||!this.user||!this.F||!b.blocks)return;
    if(!navigator.onLine){this.msg='Sem internet: o livro será enviado numa próxima sincronização.';this.ui();return}
    const json=JSON.stringify(b.blocks);if(json.length>30e6){this.msg='«'+cleanTitle(b.title)+'» é grande demais para a nuvem gratuita; fica só neste aparelho.';this.ui();return}
    const fs=this.F.fs,key=userKey(b),ps=chunkStr(json,250000);
    try{for(let i=0;i<ps.length;i++){this.msg='A enviar «'+cleanTitle(b.title)+'» '+(i+1)+'/'+ps.length+'…';this.ui();await fs.setDoc(this.dref('parts',key+'__'+String(i).padStart(4,'0')),{i,d:ps[i]})}
      await fs.setDoc(this.dref('books',key),{title:b.title,n:b.n,cover:b.cover||'',hash:b.hash||'',parts:ps.length,t:Date.now()});
      this.cbooks.set(key,{title:b.title,parts:ps.length});this.msg='Livro guardado na nuvem.'}
    catch(e){this.msg=cloudErr(e)}this.ui()},
  async pullBook(key){const m=this.cbooks.get(key);if(!this.user||!m)return;Busy.show('A descarregar da nuvem…',cleanTitle(m.title),{cancel:true});
    try{let j='';for(let i=0;i<m.parts;i++){if(Busy.cancelled)return;Busy.progress(i/m.parts,'Parte '+(i+1)+' de '+m.parts);
        const d=await this.F.fs.getDoc(this.dref('parts',key+'__'+String(i).padStart(4,'0')));if(!d.exists())throw new Error('parte em falta');j+=d.data().d}
      const u=(await getUser(key))||{},b={id:'b'+Date.now(),title:m.title,hash:m.hash||'',blocks:JSON.parse(j),cover:m.cover||'',n:m.n,pos:u.pos||0,fav:u.fav||[],marks:u.marks||[],t:Date.now()};
      await putContent(b);await put(b);Busy.hide();await renderLib();toast('Livro descarregado.')}
    catch(e){console.error(e);Busy.fail(cloudErr(e),{retry:()=>Cloud.pullBook(key)})}},
  remove(){}   // apagar o livro neste aparelho não apaga os dados do utilizador nem a cópia na nuvem
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)Cloud.flush()});addEventListener('pagehide',()=>Cloud.flush());
addEventListener('online',()=>{if(Cloud.user){Cloud.flush();Cloud.sync()}});
