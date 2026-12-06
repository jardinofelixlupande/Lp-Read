/* DMRead – Nuvem: Firebase Auth (Google) + Firestore. Livros guardados em partes (≤250 mil caracteres cada).
   users/{uid}/meta/settings · users/{uid}/books/{id} (progresso, favoritos) · users/{uid}/books/{id}/parts/{0000…} (conteúdo) */
const Cloud={cfg:false,ok:false,user:null,busy:false,tm:{},last:0,
  say(m){['#mst','#msg'].forEach(s=>{const e=$(s);if(e)e.textContent=m})},
  ui(){const t=$('#cu'),bi=$('#mi-in'),bs=$('#mi-sync');
    if(!this.cfg){t.textContent='Nuvem não configurada.';bi.hidden=bs.hidden=true;return}
    if(!this.ok){t.textContent='Nuvem indisponível (sem internet?).';bi.hidden=bs.hidden=true;return}
    bi.hidden=false;
    if(this.user){t.textContent='Ligado como '+(this.user.email||'utilizador');bi.textContent='Terminar sessão';bs.hidden=false}
    else{t.textContent='Sem sessão. Entre para guardar livros e progresso na nuvem.';bi.textContent='Entrar com Google';bs.hidden=true}},
  async init(){const c=window.FIREBASE_CONFIG;this.cfg=!!(c&&c.apiKey);this.ui();if(!this.cfg)return;
    try{const B='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
      for(const f of['app','auth','firestore'])await new Promise((ok,no)=>{const s=document.createElement('script');s.src=B+f+'-compat.js';s.onload=ok;s.onerror=no;document.head.append(s)});
      firebase.initializeApp(c);this.auth=firebase.auth();this.db=firebase.firestore();this.ok=true;
      this.auth.onAuthStateChanged(u=>{this.user=u;this.ui();if(u)this.sync()})}catch(e){this.ok=false}
    this.ui()},
  async signIn(){try{await this.auth.signInWithPopup(new firebase.auth.GoogleAuthProvider())}catch(e){this.say('Não foi possível entrar: '+(e.code||e.message))}},
  uref(){return this.db.collection('users').doc(this.user.uid)},
  bref(id){return this.uref().collection('books').doc(id)},
  cut(s,n){const o=[];let a=0;while(a<s.length){let e=Math.min(a+n,s.length);if(e<s.length){const c=s.charCodeAt(e);if(c>=0xDC00&&c<=0xDFFF)e--}o.push(s.slice(a,e));a=e}return o},
  queueSettings(){if(!this.user)return;clearTimeout(this.tm.s);this.tm.s=setTimeout(()=>this.pushSettings().catch(()=>{}),3000)},
  async pushSettings(){await this.uref().collection('meta').doc('settings').set(JSON.parse(JSON.stringify(S)))},
  queueState(b){if(!this.user)return;clearTimeout(this.tm[b.id]);this.tm[b.id]=setTimeout(()=>this.pushState(b).catch(()=>{}),4000)},
  async pushState(b){await this.bref(b.id).set({title:b.title,n:b.n,pos:b.pos,fav:b.fav||[],u:b.u||Date.now()},{merge:true})},
  async pushBook(b){if(!this.user)return;const bk=this.bref(b.id),ps=this.cut(JSON.stringify(b.blocks),250000);
    try{for(let i=0;i<ps.length;i++){this.say('A enviar “'+b.title+'” '+(i+1)+'/'+ps.length+'…');
        await bk.collection('parts').doc(String(i).padStart(4,'0')).set({i,d:ps[i]})}
      await bk.set({title:b.title,n:b.n,pos:b.pos,fav:b.fav||[],u:b.u||Date.now(),parts:ps.length,del:false},{merge:true});this.say('Livro guardado na nuvem.')}
    catch(e){this.say('Falha ao enviar: '+(e.code||e.message))}},
  async pullBook(id,c){const s=await this.bref(id).collection('parts').orderBy('i').get();
    if(s.size!==c.parts)return false;let j='';s.forEach(d=>j+=d.data().d);
    const b={id,title:c.title,blocks:JSON.parse(j),pos:c.pos||0,n:c.n,fav:c.fav||[],u:c.u,t:c.u};
    await putContent(b);await tx('b','readwrite',st=>st.put(strip(b)));return true},
  async remove(id){if(!this.user)return;try{const bk=this.bref(id),ps=await bk.collection('parts').get();
      for(const d of ps.docs)await d.ref.delete();await bk.set({del:true,u:Date.now()})}catch(e){}},
  async sync(){if(!this.user||this.busy)return;this.busy=true;this.last=Date.now();this.say('A sincronizar…');
    try{const sd=await this.uref().collection('meta').doc('settings').get();
      if(sd.exists&&(sd.data().st||0)>(S.st||0)){Object.assign(S,sd.data());try{localStorage.setItem('S',JSON.stringify(S))}catch(e){}apply()}
      else await this.pushSettings();
      const snap=await this.uref().collection('books').get(),cloud=new Map();snap.forEach(d=>cloud.set(d.id,d.data()));
      let loc=await all(),lm=new Map(loc.map(b=>[b.id,b])),skip=0,got=0;
      for(const [id,c] of cloud){const b=lm.get(id);
        if(c.del){if(b)await del(id);continue}
        if(!c.parts)continue;
        if(!b){if(S.max&&loc.length>=S.max){skip++;continue}this.say('A baixar “'+c.title+'”…');if(await this.pullBook(id,c)){loc.push({id});got++}}
        else if((c.u||0)>(b.u||0)){b.pos=c.pos;b.fav=c.fav||[];b.u=c.u;await tx('b','readwrite',st=>st.put(strip(b)))}
        else if((b.u||0)>(c.u||0))await this.pushState(b)}
      for(const b of loc){const c=cloud.get(b.id);if(b.blocks&&(!c||(!c.parts&&!c.del)))await this.pushBook(b)}
      renderLib();this.say('Sincronizado'+(got?' · '+got+' livro(s) novo(s)':'')+(skip?' · '+skip+' ficaram na nuvem (limite de livros)':'')+'.')}
    catch(e){this.say('Falha ao sincronizar: '+(e.code||e.message))}
    this.busy=false}
};
$('#mi-in').onclick=()=>Cloud.user?Cloud.auth.signOut():Cloud.signIn();
$('#mi-sync').onclick=()=>Cloud.sync();
addEventListener('online',()=>Cloud.sync());
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Cloud.user&&Date.now()-Cloud.last>60000)Cloud.sync()});
