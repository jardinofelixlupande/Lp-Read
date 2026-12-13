/* LPRead – Nuvem OPCIONAL (Firebase: e-mail + palavra-passe, Firestore, plano gratuito).
   Sem conta tudo fica só neste aparelho. Com conta sincronizam-se trechos, notas, marcadores, posição de leitura, vocabulário e definições;
   os livros (só o TEXTO processado, nunca o PDF) vão para a nuvem apenas se o utilizador os escolher: no máximo 5 por conta.
   users/{uid}/meta/settings · meta/cloud (registo dos livros, máx. 5) · data/{documento} · parts/{documento__0000} · books/{documento} (formato antigo, só leitura)

   Princípios:
   · Firestore LITE (pedidos HTTP simples): sem canais de streaming que o WebView do Android corta, e com menos código.
   · Nada de "Sem ligação à internet" por palpite: os erros são classificados (rede, servidor, sessão, permissões, tempo, quota) depois de testar a ligação a sério.
   · Alterações pendentes ficam guardadas no aparelho (registos com t > sv, definições com st > sst, fila de livros) e são reenviadas até terem sucesso.
   · Uma sincronização de cada vez; pedidos de sincronização durante outra juntam-se numa só repetição.
   · Leitura incremental: só se lêem os documentos alterados depois da última sincronização (campo ts do servidor); o botão "Sincronizar agora" lê tudo. */
const CLOUD_V='13.4.0',CLOUD_BASE='https://www.gstatic.com/firebasejs/'+CLOUD_V+'/firebase-',MAXB=5;
const AUTH_MSG={'auth/invalid-email':'E-mail inválido.','auth/missing-email':'Escreve o teu e-mail.','auth/missing-password':'Escreve a palavra-passe.',
  'auth/weak-password':'Palavra-passe fraca (mínimo 6 caracteres).','auth/email-already-in-use':'Já existe uma conta com este e-mail.',
  'auth/invalid-credential':'E-mail ou palavra-passe incorretos.','auth/wrong-password':'E-mail ou palavra-passe incorretos.','auth/user-not-found':'Não existe conta com este e-mail.',
  'auth/too-many-requests':'Demasiadas tentativas. Aguarda um pouco.','auth/network-request-failed':'Falha de rede ao contactar o serviço de contas.',
  'auth/operation-not-allowed':'Login por e-mail desativado no Firebase.','auth/user-disabled':'Esta conta foi desativada.',
  'auth/invalid-api-key':'Chave do Firebase inválida (firebase/firebase-config.js).','auth/api-key-not-valid.-please-pass-a-valid-api-key.':'Chave do Firebase inválida (firebase/firebase-config.js).',
  'auth/unauthorized-domain':'Domínio não autorizado no Firebase (Authentication → Settings → Authorized domains).','auth/app-not-authorized':'A chave do Firebase não autoriza esta app.',
  'auth/internal-error':'Erro interno do serviço de contas. Tenta de novo.'};
const authMsg=e=>(e&&e.cloud&&e.cloud.msg)||(e&&AUTH_MSG[e.code])||(e&&/requests-from-referer|api-key/.test(e.code||'')?'A chave do Firebase recusou este pedido (origem https://localhost). Ver README.':'')||'Não foi possível concluir. Tenta novamente.';
/* versão com teste real de ligação (a mensagem "falha de rede" só aparece se a internet falhar mesmo) */
async function authMsgA(e){if(e&&(e.sdk||(e.code==='auth/network-request-failed')||e instanceof TypeError)){const c=await classify(e);return c.msg}return authMsg(e)}
/* nome antigo: mapeamento simples, sem afirmar que não há internet */
const cloudErr=e=>(e&&e.cloud&&e.cloud.msg)||(/permission-denied/.test((e&&e.code)||'')?'Sem permissão na nuvem.':/resource-exhausted|quota/.test((e&&e.code)||'')?'Limite diário da nuvem atingido.':'Falha ao sincronizar.');
const T=(p,ms=25000)=>tmo(p,ms,'timeout');
const chunkStr=(s,n)=>{const o=[];let a=0;while(a<s.length){let e=Math.min(a+n,s.length);if(e<s.length){const c=s.charCodeAt(e);if(c>=0xDC00&&c<=0xDFFF)e--}o.push(s.slice(a,e));a=e}return o};   // formato antigo dos livros (leitura)
const lsj=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
const lss=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const hhmm=t=>new Date(t).toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'});
/* A internet existe? Testa o serviço Google/Firebase e um ponto de referência; navigator.onLine é só uma pista (no WebView mente). */
async function probeNet(ms=4500){const hit=u=>fetchT(u,{mode:'no-cors',cache:'no-store'},ms).then(()=>true,()=>false);
  const [fb,web]=await Promise.all([hit('https://firestore.googleapis.com/'),hit('https://www.gstatic.com/generate_204')]);
  return {fb,web,any:fb||web,nav:typeof navigator!=='undefined'?navigator.onLine:null}}
/* Classifica um erro: {k,msg,retry,wait}. k = cfg|sdk|net|srv|timeout|auth|perm|quota|limit|size|integrity|cfgauth|other */
async function classify(e,noProbe){if(e&&e.cloud)return e.cloud;
  const code=String((e&&e.code)||'').replace(/^(firestore|auth)\//,''),msg=String((e&&e.message)||e||''),s=code+' '+msg,mk=(k,m,retry,wait)=>({k,msg:m,retry:!!retry,wait:wait||0});
  if(code==='cfg')return mk('cfg','Falta configurar o Firebase (firebase/firebase-config.js).',false);
  if(/resource-exhausted|quota/i.test(s))return mk('quota','Limite diário gratuito da nuvem atingido. Volta a tentar mais tarde.',true,3600e3);
  if(/permission-denied/i.test(code))return mk('perm','Sem permissão na nuvem. Publica as regras do Firestore (ver README).',false,1800e3);
  if(/unauthenticated|user-token-expired|invalid-user-token|requires-recent-login|user-not-found|user-disabled/i.test(code))return mk('auth','A sessão expirou. Entra de novo na conta.',false);
  if(/api-key|requests-from-referer|app-not-authorized|unauthorized-domain|operation-not-allowed/i.test(code))return mk('cfgauth','O Firebase recusou este pedido ('+code+'). Verifica as chaves e os domínios autorizados.',false,3600e3);
  if((e&&e.name==='TimeoutError')||/timeout|deadline-exceeded/i.test(s))return mk('timeout','O servidor demorou a responder.',true);
  if(/aborted|already-exists|failed-precondition/i.test(code)&&!/offline/i.test(msg))return mk('other','Conflito ao gravar ('+code+'). Tenta de novo.',true);
  if(e&&e.sdk||/dynamically imported module|importing a module|module script/i.test(msg)){const p=noProbe?null:await probeNet();return p&&!p.any?mk('net','Sem ligação à internet.',true):mk('sdk','Não foi possível carregar o módulo de sincronização.',true)}
  if(/unavailable|network|offline|failed to fetch|load failed|networkerror/i.test(s)){const p=noProbe?null:await probeNet();   // só diz "sem internet" se a ligação falhar mesmo
    return p&&p.any?mk('srv','O servidor de sincronização não está acessível neste momento.',true):mk('net','Sem ligação à internet.',true)}
  return mk('other','Falha ao sincronizar'+(code?' ('+code+')':'')+'.',true)}
/* repõe no livro (e no leitor, se aberto) o que veio da nuvem */
async function mirrorBook(key,u){const b=(await all()).find(x=>userKey(x)===key);
  if(b){b.fav=u.fav||[];b.marks=u.marks||[];b.pos=u.pos||0;await tx('b','readwrite',s=>s.put(strip(b)))}
  if(cur&&userKey(cur)===key){cur.fav=(u.fav||[]).map(f=>relocate(cur.blocks,f));cur.marks=u.marks||[];renderFav();repaintAll()}}
const plur=n=>n+(n===1?' alteração por enviar':' alterações por enviar');
const Cloud={user:null,F:null,auth:null,db:null,msg:'',state:'off',err:null,cbooks:new Map(),reg:null,last:0,since:null,bq:{},
  pend:{u:new Set(),s:false},tm:{},retryN:0,loadN:0,_run:null,_again:false,_full:false,_lp:null,_progress:'',_ui:false,_cur:'',_uid:'',
  get busy(){return !!this._run},
  ok(){return !!(window.FIREBASE_CONFIG&&window.FIREBASE_CONFIG.apiKey)},
  /* ---------- arranque e contas ---------- */
  load(){return this._lp||(this._lp=(async()=>{
    if(!this.ok())throw Object.assign(new Error('cfg'),{code:'cfg'});
    let app,auth,fs;try{[app,auth,fs]=await Promise.all(['app','auth','firestore-lite'].map(n=>import(CLOUD_BASE+n+'.js')))}catch(e){throw Object.assign(e,{sdk:true})}
    const a=app.getApps().length?app.getApp():app.initializeApp(window.FIREBASE_CONFIG);
    let au;try{au=auth.initializeAuth(a,{persistence:[auth.indexedDBLocalPersistence,auth.browserLocalPersistence]})}catch(e){au=auth.getAuth(a)}   // sem iframe/popup: só e-mail + palavra-passe
    this.auth=au;this.db=fs.getFirestore(a);this.F={app,auth,fs};
    auth.onAuthStateChanged(au,u=>this._authChanged(u));return this.F})().catch(e=>{this._lp=null;throw e}))},   // se falhar, a próxima chamada tenta de novo
  init(){let on=false;try{on=localStorage.getItem('cloudOn')==='1'}catch(e){}
    if(on)this._boot();this.ui();
    try{const A=typeof nativePlugin==='function'&&nativePlugin('App');if(A)Promise.resolve(A.addListener('appStateChange',s=>{if(s.isActive)this.wake()})).catch(()=>{})}catch(e){}},
  /* carrega o Firebase; se falhar (por exemplo, app aberta sem rede) repete com intervalos crescentes em vez de ficar sem sincronização até ao próximo arranque */
  _boot(){this.load().then(()=>{this.loadN=0;if(this.err&&(this.err.k==='net'||this.err.k==='sdk')){this.err=null;this._status();this.ui()}},async e=>{this.err=await classify(e);this._status();this.ui();clearTimeout(this.tm.l);this.tm.l=setTimeout(()=>this._boot(),Math.min(600e3,15e3*Math.pow(2,this.loadN++)))})},
  ui(){const e=$('#mi-acc');if(e)e.textContent=this.user?'Conta · '+this.user.email:'Conta';if(typeof accUi==='function')accUi()},
  async signIn(m,p){const F=await this.load();await F.auth.signInWithEmailAndPassword(this.auth,m,p)},
  async signUp(m,p){const F=await this.load();await F.auth.createUserWithEmailAndPassword(this.auth,m,p)},
  async reset(m){const F=await this.load();await F.auth.sendPasswordResetEmail(this.auth,m)},
  async signOut(){const F=await this.load();await F.auth.signOut(this.auth)},
  async _authChanged(u){this.user=u;try{localStorage.setItem('cloudOn',u?'1':'')}catch(e){}
    if(!u){Object.values(this.tm).forEach(clearTimeout);this.tm={};this.state='off';this.msg='';this.err=null;this.reg=null;this.cbooks=new Map();this.bq={};this.since=null;this.pend={u:new Set(),s:false};this.ui();return}
    const id=u.uid;this._uid=id;this.since=lsj('lp_since_'+id,null);this.reg=lsj('lp_reg_'+id,null);this.cbooks=new Map(Object.entries((this.reg&&this.reg.books)||{}));this.bq=lsj('lp_bq_'+id,{});
    await this._adopt(id);await this._recount();this._status();this.ui();
    this.sync({full:!this.since||Date.now()-(lsj('lp_full_'+id,0)||0)>864e5})},
  /* outra conta neste aparelho: o que já estava "enviado" para a conta anterior ainda não existe nesta */
  async _adopt(id){const prev=localStorage.getItem('lp_uid');if(prev===id)return;
    if(prev){for(const u of await allUsers())if(u.sv)await tx('u','readwrite',s=>s.put({...u,sv:0}));S.sst=0;persistS()}
    try{localStorage.setItem('lp_uid',id)}catch(e){}},
  col(n){return this.F.fs.collection(this.db,'users',this.user.uid,n)},
  dref(n,id){return this.F.fs.doc(this.db,'users',this.user.uid,n,id)},
  _T(p,ms){return T(p,ms||25000)},
  /* repete pedidos temporariamente falhados (rede, tempo, servidor) com espera crescente; erros definitivos saem logo */
  async _retry(fn,ms,tries=3){let last;for(let i=0;i<tries;i++){try{return await this._T(Promise.resolve().then(fn),ms)}catch(e){last=e;const c=await classify(e,true);if(!c.retry||c.k==='quota'||i===tries-1)throw e;await new Promise(r=>setTimeout(r,800*Math.pow(3,i)))}}throw last},
  /* ---------- estado verdadeiro (nunca "Sincronizado" com pendências) ---------- */
  _count(){return this.pend.u.size+(this.pend.s?1:0)+Object.keys(this.bq).length},
  async _recount(){const us=await allUsers();this.pend.u=new Set(us.filter(u=>(u.t||0)>(u.sv||0)).map(u=>u.key));this.pend.s=(S.st||0)>(S.sst||0)},
  _status(){const n=this._count();
    if(!this.user){this.state='off';this.msg=this.err?this.err.msg:'';return}
    if(this._run){this.state='syncing';this.msg=this._progress||'A sincronizar…';return}
    if(this.err){this.state=this.err.k==='net'||this.err.k==='srv'||this.err.k==='timeout'||this.err.k==='sdk'||this.err.k==='quota'?'pending':'error';this.msg=this.err.msg+(n?' · '+plur(n):'');return}
    if(n){this.state='pending';this.msg=plur(n);return}
    this.state='idle';this.msg=this.last?'Sincronizado às '+hhmm(this.last):'Pronto'},
  /* ---------- gatilhos ---------- */
  queueSettings(){if(!this.user)return;this.pend.s=true;this._schedule('set')},
  queueState(b,kind){if(!this.user)return;this.pend.u.add(typeof b==='string'?b:userKey(b));this._schedule(kind==='p'?'pos':'doc')},
  /* alterações de trechos/definições: pouco depois; só a posição de leitura: com calma (poupa escritas) e sempre ao fechar o livro/sair da app */
  _schedule(kind){const ms={doc:6000,set:8000,pos:120000,book:1500}[kind]||6000,at=Date.now()+ms;
    if(this.tm.d&&this.tm.at<=at)return;clearTimeout(this.tm.d);this.tm.at=at;this.tm.d=setTimeout(()=>{this.tm.d=0;this.sync({})},ms);this._status();this.ui()},
  flush(){if(!this.user||!this.F)return Promise.resolve();return this.sync({quick:true})},
  wake(force){if(!this.user){let on=false;try{on=localStorage.getItem('cloudOn')==='1'}catch(e){}if(on&&!this.F&&this.ok()){clearTimeout(this.tm.l);this.loadN=0;this._boot()}return}
    if(force||this._count()||Date.now()-this.last>3e5){this.retryN=0;clearTimeout(this.tm.r);this.tm.r=0;this.sync({})}},
  _retryLater(c){clearTimeout(this.tm.r);this.tm.r=0;if(!c.retry&&!c.wait)return;const n=this.retryN=(this.retryN||0)+1,ms=c.wait||Math.min(600e3,15e3*Math.pow(2,n-1))*(.8+Math.random()*.4);this.tm.r=setTimeout(()=>{this.tm.r=0;this.sync({})},ms);this.tm.rat=Date.now()+ms},
  /* ---------- sincronização: uma de cada vez ---------- */
  sync(o={}){if(!this.user||!this.F)return Promise.resolve();
    if(this._run){this._again=true;if(o.full)this._full=true;return this._run}
    if(o.full||o.manual){clearTimeout(this.tm.r);this.tm.r=0;this.retryN=0}
    this._run=(async()=>{try{do{this._again=false;const full=!!(o.full||this._full);this._full=false;await this._safe(o,full);o={}}while(this._again&&this.user)}
      finally{this._run=null;this._cur='';this._progress='';try{await this._recount()}catch(e){}this._status();this.ui();
        if(this._ui){this._ui=false;try{await renderLib();if(typeof showPane==='function'&&!$('#lib').hidden)showPane(tab)}catch(e){}}}})();
    this._status();this.ui();return this._run},
  async _safe(o,full){try{await this._cycle(o,full);this.err=null;this.retryN=0;this.last=Date.now()}
    catch(e){console.error(e);const c=await classify(e);
      if(c.k==='auth'&&!o._reauth&&this.user){try{await tmo(this.user.getIdToken(true),12000,'timeout');return this._safe({...o,_reauth:1},full)}catch(x){}}   // uma tentativa de renovar a sessão
      this.err=c;this._retryLater(c)}},
  async _cycle(o,full){this._progress='A sincronizar…';this._status();this.ui();await this.load();
    if(!o.quick)await this._pull(full);
    await this._pushData();await this._pushSettings();
    if(!o.quick)await this._books()},
  /* ---------- ler (incremental) ---------- */
  async _pull(full){const fs=this.F.fs,W=full?null:this.since,id=this.user.uid;
    const mk=n=>W?fs.query(this.col(n),fs.where('ts','>=',new fs.Timestamp(W.s,W.n))):this.col(n);
    const [ms,ds]=await Promise.all([this._T(fs.getDocs(mk('meta'))),this._T(fs.getDocs(mk('data')))]);
    let mx=W?{...W}:null;const seen=t=>{if(t&&typeof t.seconds==='number'&&(!mx||t.seconds>mx.s||(t.seconds===mx.s&&t.nanoseconds>mx.n)))mx={s:t.seconds,n:t.nanoseconds}};
    const metas=[],datas=[];ms.forEach(d=>metas.push([d.id,d.data()]));ds.forEach(d=>datas.push([d.id,d.data()]));let hasReg=false;
    for(const [k,x] of metas){seen(x.ts);if(k==='settings')await this._mergeSettings(x);else if(k==='cloud'){hasReg=true;this._setReg(x)}}
    for(const [k,x] of datas){seen(x.ts);await this._mergeData(k,x)}
    if(full&&!hasReg)await this._legacyReg();
    if(mx){this.since=mx;lss('lp_since_'+id,mx)}if(full)lss('lp_full_'+id,Date.now())},
  _setReg(x){const j=JSON.stringify((x&&x.books)||{});this.reg={books:(x&&x.books)||{}};lss('lp_reg_'+this._uid,this.reg);this.cbooks=new Map(Object.entries(this.reg.books));if(j!==this._regJson){this._regJson=j;this._ui=true}},
  /* conta criada antes do registo: junta os livros já enviados (formato antigo) ao registo. Nunca apaga nada. */
  async _legacyReg(){const fs=this.F.fs,snap=await this._T(fs.getDocs(this.col('books'))),books={};
    snap.forEach(d=>{const x=d.data();books[d.id]={t:String(x.title||'').slice(0,200),n:x.n||0,h:x.hash||'',p:x.parts||0,z:0,s:1,st:'ok',u:x.t||0,g:1}});
    if(Object.keys(books).length)await this._T(fs.setDoc(this.dref('meta','cloud'),{v:2,books,ts:fs.serverTimestamp()}));
    this._setReg({books})},
  async _mergeData(key,rd){const r=normUser({...rd,key});let out=null;   // ler + fundir + gravar na MESMA transação: uma edição local em simultâneo não se perde
    await tx('u','readwrite',st=>{const q=st.get(key);q.onsuccess=()=>{const l0=q.result;
      if(!l0){const rec={...r,sv:r.t||0};st.put(rec);out={rec,toLocal:true};return}
      const l=normUser(l0),m=mergeUser(l,r),toLocal=!sameUser(l,m),toRemote=!sameUser(r,m),rec={...m,sv:l0.sv||0};
      if(toRemote)rec.t=Math.max(rec.t,(rec.sv||0)+1);else rec.sv=rec.t;     // o que a nuvem ainda não tem fica por enviar; o resto fica sincronizado
      if(toLocal||rec.sv!==(l0.sv||0)||rec.t!==(l0.t||0))st.put(rec);out={rec,toLocal}};return q});
    if(out&&out.toLocal){await mirrorBook(key,out.rec);this._ui=true}},
  async _mergeSettings(rs){const L={stm:S.stm,st:S.st,vdel:S.vdel};SYNC_KEYS.forEach(k=>{if(S[k]!==undefined)L[k]=S[k]});
    const m=mergeSettings(L,rs);
    if(m.toLocal){Object.assign(S,m.vals);S.vocab=m.vocab;S.vdel=m.vdel;S.stm={...(S.stm||{}),...m.stm};snapS();apply();if(cur)repaintAll();this._ui=true}
    S.st=Math.max(S.st||0,m.st);
    if(m.toRemote){if((S.st||0)<=(S.sst||0))S.st=(S.sst||0)+1;this.pend.s=true}else S.sst=S.st;persistS()},
  /* ---------- enviar ---------- */
  async _pushData(){const us=(await allUsers()).filter(u=>(u.t||0)>(u.sv||0));if(!us.length)return;const fs=this.F.fs;
    for(let i=0;i<us.length;i+=20){const part=us.slice(i,i+20),wb=fs.writeBatch(this.db),ok=[];
      for(const u of part){let d=JSON.parse(JSON.stringify(cloudUser(u)));if(JSON.stringify(d).length>900000)d.del={};if(JSON.stringify(d).length>900000){this.big=(this.big||0)+1;continue}   // limite de 1 MiB por documento
        wb.set(this.dref('data',u.key),{...d,ts:fs.serverTimestamp()});ok.push(u)}
      if(!ok.length)continue;await this._retry(()=>wb.commit(),40000);
      for(const u of ok)await tx('u','readwrite',s=>{const q=s.get(u.key);q.onsuccess=()=>{const c=q.result;if(c&&c.t===u.t)s.put({...c,sv:u.t})};return q})}},    // só marca como enviado se não mudou entretanto
  async _pushSettings(){if(!((S.st||0)>(S.sst||0)))return;const fs=this.F.fs,o={v:2};SYNC_KEYS.forEach(k=>{if(S[k]!==undefined)o[k]=S[k]});o.stm=S.stm||{};o.vdel=S.vdel||{};o.st=S.st;
    const d=JSON.parse(JSON.stringify(o));d.ts=fs.serverTimestamp();const st=S.st;
    await this._retry(()=>fs.setDoc(this.dref('meta','settings'),d),30000);if(S.st===st){S.sst=st;persistS()}},
  /* ---------- livros na nuvem (no máximo 5, escolhidos pelo utilizador) ---------- */
  _saveBq(){lss('lp_bq_'+this._uid,Object.keys(this.bq).length?this.bq:null)},
  slots(){const used=new Set(Object.keys((this.reg&&this.reg.books)||{}));Object.entries(this.bq).forEach(([k,q])=>{if(q.op==='del')used.delete(k);else used.add(k)});return used.size},
  bookState(key){const q=this.bq[key],e=this.reg&&this.reg.books[key];
    if(q)return q.op==='up'?(this._cur===key?'sending':'queued'):'removing';
    return !e?'':e.st==='ok'?'ok':e.st==='del'?'removing':'partial'},
  /* liga/desliga um livro da nuvem: o limite é verificado aqui e, de forma definitiva, pelo servidor (regras + transação) */
  setBook(key,on){if(!this.user)return {ok:false,msg:'Entra na conta primeiro.'};
    const e=this.reg&&this.reg.books[key],q=this.bq[key];
    if(on){if(e&&e.st==='ok'&&!(q&&q.op==='del')){delete this.bq[key];this._saveBq();return {ok:true}}
      if(!e&&!(q&&q.op==='up')&&this.slots()>=MAXB)return {ok:false,msg:'Limite de '+MAXB+' livros na nuvem atingido. Remove um primeiro.'};
      this.bq[key]={op:'up',t:Date.now(),tries:0}}
    else{if(!e){delete this.bq[key];this._saveBq();return {ok:true}}this.bq[key]={op:'del',t:Date.now(),tries:0}}
    this._saveBq();this._status();this.ui();this._schedule('book');return {ok:true}},
  async _ensureReg(){if(this.reg)return;const d=await this._T(this.F.fs.getDoc(this.dref('meta','cloud')));if(d.exists())this._setReg(d.data());else await this._legacyReg()},
  async _books(){const ks=Object.keys(this.bq);if(!ks.length)return;await this._ensureReg();
    ks.sort((a,b)=>(this.bq[a].op==='del'?0:1)-(this.bq[b].op==='del'?0:1));   // primeiro as remoções (libertam lugar), depois os envios
    for(const key of ks){const it=this.bq[key];if(!it)continue;this._cur=key;
      try{if(it.op==='up')await this._upBook(key);else await this._delBook(key);delete this.bq[key];this._saveBq();this._ui=true}
      catch(e){const c=await classify(e);it.tries=(it.tries||0)+1;it.err=c.msg;this._saveBq();
        if(c.k==='limit'||c.k==='size'||c.k==='integrity'){delete this.bq[key];this._saveBq();toast(c.msg,4500);this._ui=true;continue}
        throw e}finally{this._cur=''}}},
  /* reserva o lugar (transação: dois aparelhos ao mesmo tempo nunca passam de 5) e devolve a entrada anterior, ou 'same' se já está igual */
  _claim(key,entry){const fs=this.F.fs,ref=this.dref('meta','cloud');
    return this._T(fs.runTransaction(this.db,async tx2=>{const s=await tx2.get(ref),books=s.exists()?(s.data().books||{}):{},old=books[key];
      if(old){if(old.st==='ok'&&old.h===entry.h)return 'same';tx2.update(ref,new fs.FieldPath('books',key),entry,'ts',fs.serverTimestamp());return old}
      if(Object.keys(books).length>=MAXB)throw cerr('limit','Limite de '+MAXB+' livros na nuvem atingido.',false);
      if(s.exists())tx2.update(ref,new fs.FieldPath('books',key),entry,'ts',fs.serverTimestamp());else tx2.set(ref,{v:2,books:{[key]:entry},ts:fs.serverTimestamp()});return null}),30000)},
  async _upBook(key){const b=(await all()).find(x=>userKey(x)===key),fs=this.F.fs;
    if(!b){const e=this.reg.books[key];if(e&&e.st==='up')await this._delBook(key);return}     // o livro já não existe aqui: liberta a reserva incompleta
    await ensureContent(b);const t=cleanTitle(b.title).slice(0,200),pk=await Pack.pack(b);
    const old=await this._claim(key,{t,n:pk.n,h:pk.h,p:pk.parts.length,z:pk.z,e:pk.e,s:Pack.VER,u:Date.now(),st:'up'});
    if(old==='same'){this._setRegBook(key,this.reg.books[key]||{st:'ok'});return}
    for(let i=0;i<pk.parts.length;i++){this._progress='A enviar «'+t+'» '+(i+1)+'/'+pk.parts.length;this._status();this.ui();
      await this._retry(()=>fs.setDoc(this.dref('parts',partId(key,i)),{i,d:fs.Bytes.fromUint8Array(pk.parts[i])}),90000)}
    for(let i=pk.parts.length;i<((old&&old.p)||0);i++)await this._T(fs.deleteDoc(this.dref('parts',partId(key,i)))).catch(()=>{});   // sobras de uma versão anterior maior
    await this._retry(()=>fs.updateDoc(this.dref('meta','cloud'),new fs.FieldPath('books',key,'st'),'ok','ts',fs.serverTimestamp()),30000);
    this._setRegBook(key,{t,n:pk.n,h:pk.h,p:pk.parts.length,z:pk.z,e:pk.e,s:Pack.VER,u:Date.now(),st:'ok'})},
  _setRegBook(key,e){const r=this.reg||{books:{}};r.books={...r.books,[key]:e};this._setReg(r)},
  /* remover da nuvem: marca "a remover" (continua a ocupar o lugar), apaga as partes e só então liberta o lugar; se for interrompido, retoma */
  async _delBook(key){const fs=this.F.fs,ref=this.dref('meta','cloud'),e=this.reg&&this.reg.books[key];
    if(e){if(e.st!=='del')await this._retry(()=>fs.updateDoc(ref,new fs.FieldPath('books',key,'st'),'del','ts',fs.serverTimestamp()),30000);
      for(let i=0;i<(e.p||0);i++)await this._T(fs.deleteDoc(this.dref('parts',partId(key,i)))).catch(()=>{});
      if(e.g||e.s===1)await this._T(fs.deleteDoc(this.dref('books',key))).catch(()=>{});
      await this._retry(()=>fs.updateDoc(ref,new fs.FieldPath('books',key),fs.deleteField(),'ts',fs.serverTimestamp()),30000);
      const r={books:{...this.reg.books}};delete r.books[key];this._setReg(r)}
    else await this._T(fs.deleteDoc(this.dref('books',key))).catch(()=>{})},
  async pullBook(key){const m=this.cbooks.get(key);if(!this.user||!m)return;
    if(m.st!=='ok'){toast('Este livro ainda não terminou de ser enviado.',3500);return}
    const nb=(await all()).length;if(S.max&&nb>=S.max){toast('Limite de '+S.max+' livros atingido. Apague um livro ou aumente o limite em ⋮ → Limite de livros.',4500);return}
    Busy.show('A descarregar da nuvem…',cleanTitle(m.t||m.title||''),{cancel:true});
    try{await this.load();const parts=[],n=m.p||0;
      for(let i=0;i<n;i++){if(Busy.cancelled)return;Busy.progress(i/n,'Parte '+(i+1)+' de '+n);
        const d=await this._retry(()=>this.F.fs.getDoc(this.dref('parts',partId(key,i))),40000);if(!d.exists())throw cerr('integrity','Faltam partes do livro na nuvem.',false);parts.push(d.data().d)}
      let blocks,cover='';
      if(m.s===1){blocks=JSON.parse(parts.join(''));const lm=await this._T(this.F.fs.getDoc(this.dref('books',key)));if(lm.exists())cover=lm.data().cover||''}   // formato antigo (com imagens)
      else blocks=await Pack.unpack(parts.map(p=>p.toUint8Array()),m.e,m.h,m.n);
      const legacyId=key.indexOf('id:')===0,b={id:legacyId?key.slice(3):'b'+Date.now(),title:m.t||m.title||'Livro',hash:legacyId?'':key,blocks,cover,n:blocks.length,pos:0,fav:[],marks:[],t:Date.now()};
      await restoreUser(b).catch(()=>false);await putContent(b);await put(b);Busy.hide();await renderLib();toast('Livro descarregado.')}
    catch(e){console.error(e);const c=await classify(e);Busy.fail(c.msg,{retry:()=>Cloud.pullBook(key)})}},
  /* compatibilidade: o envio já não é automático; o utilizador escolhe os livros em Conta → Livros na nuvem */
  pushBook(){return Promise.resolve()},
  remove(){},   // apagar o livro neste aparelho não apaga os dados do utilizador nem a cópia na nuvem
  /* ---------- diagnóstico real ---------- */
  async diagnose(){const out=[],add=(n,ok,t)=>out.push({n,ok,t});
    const p=await probeNet();add('Internet',p.any,p.any?(p.fb?'serviços Google acessíveis':'internet ativa, mas o Firebase não respondeu'):'sem resposta (navigator.onLine='+p.nav+')');if(!p.any)return out;
    try{await this.load();add('Módulos Firebase',true,'versão '+CLOUD_V+' (Firestore Lite)')}catch(e){add('Módulos Firebase',false,(await classify(e,true)).msg);return out}
    add('Sessão',!!this.user,this.user?this.user.email:'sem sessão iniciada');if(!this.user)return out;
    try{await tmo(this.user.getIdToken(true),12000,'timeout');add('Credenciais',true,'sessão válida')}catch(e){add('Credenciais',false,(await classify(e)).msg);return out}
    const t0=Date.now();try{await this._T(this.F.fs.getDoc(this.dref('meta','settings')),15000);add('Firestore (leitura)',true,(Date.now()-t0)+' ms')}
    catch(e){add('Firestore (leitura)',false,(await classify(e)).msg+' ['+((e&&e.code)||'sem código')+']')}
    add('Alterações por enviar',this._count()===0,String(this._count()));return out}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)Cloud.flush();else Cloud.wake()});addEventListener('pagehide',()=>Cloud.flush());
addEventListener('online',()=>Cloud.wake(true));
