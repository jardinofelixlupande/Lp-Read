/* LPRead – Conta (opcional): painel simples, estado verdadeiro da sincronização, diagnóstico da ligação,
   escolha dos livros na nuvem (máx. 5) e livros que só existem na nuvem */
const kb=z=>!z?'':z>1048576?(z/1048576).toFixed(1)+' MB':Math.max(1,Math.round(z/1024))+' KB';
const CB_ST={ok:'Na nuvem',queued:'Na fila para enviar…',sending:'A enviar…',removing:'A remover…',partial:'Envio incompleto'};
function accUi(){const u=Cloud.user;$('#ac-out').hidden=!!u;$('#ac-in').hidden=!u;
  if(u){const m=Cloud.msg||'';$('#acu').textContent=u.email;$('#acav').textContent=(u.email||'?')[0].toUpperCase();
    $('#acst').textContent=Cloud.busy?(m||'A sincronizar…'):(m||'Pronto');$('#acst').dataset.s=Cloud.state;
    $('#acy').disabled=!!Cloud.busy;$('#acy').textContent=Cloud.state==='error'||Cloud.state==='pending'?'Tentar novamente':'Sincronizar agora';
    $('#acbn').textContent=Cloud.slots()+'/'+MAXB}
  $('#acs').textContent=u?'':(Cloud.msg||'');$('#cb').hidden=!!u||!!S.cbHide||!Cloud.ok();
  if(!$('#cbk').hidden)clRender()}
const accBusy=on=>['aci','acc','acr'].forEach(i=>$('#'+i).disabled=on);
async function accDo(fn,okMsg){const m=$('#acm').value.trim(),p=$('#acp').value;accBusy(true);Cloud.msg='';accUi();
  try{await fn(m,p);Cloud.msg=okMsg||'';$('#acp').value=''}catch(e){Cloud.msg=await authMsgA(e)}accBusy(false);accUi()}
$('#aci').onclick=()=>accDo((m,p)=>Cloud.signIn(m,p));
$('#acc').onclick=()=>accDo((m,p)=>Cloud.signUp(m,p));
$('#acr').onclick=()=>{const m=$('#acm').value.trim();if(!m){Cloud.msg='Escreve o teu e-mail acima.';accUi();return}accDo(async()=>{await Cloud.reset(m)},'E-mail enviado para repor a palavra-passe.')};
$('#acy').onclick=()=>Cloud.sync({full:true,manual:true});      // manual: lê tudo e ignora a espera entre tentativas
$('#aco').onclick=async()=>{try{await Cloud.signOut();Cloud.msg=''}catch(e){Cloud.msg=await authMsgA(e)}accUi()};
/* testa cada passo da ligação (internet → módulos → sessão → credenciais → leitura no Firestore) */
$('#acd').onclick=async()=>{const o=$('#acdg'),b=$('#acd');o.hidden=false;o.textContent='A testar…';b.disabled=true;
  try{o.textContent=(await Cloud.diagnose()).map(x=>(x.ok?'✓ ':'✗ ')+x.n+': '+x.t).join('\n')}catch(e){o.textContent='✗ O teste falhou: '+((e&&e.message)||e)}b.disabled=false};
$('#acb').onclick=()=>{Cloud.ui();openSheet('#cbk');clRender()};
$('#mi-acc').onclick=()=>{Cloud.ui();openSheet('#ac')};
$('#cbo').onclick=()=>openSheet('#ac');$('#cbx').onclick=()=>{S.cbHide=1;saveS();$('#cb').hidden=true};
/* escolha dos livros que ficam na nuvem: o limite (5) é verificado aqui e, de forma definitiva, pelo servidor */
async function clRender(){const L=$('#cbl');if(!L||!Cloud.user)return;const bs=(await all()).sort((a,b)=>(b.t||0)-(a.t||0)),reg=(Cloud.reg&&Cloud.reg.books)||{},have=new Set();
  const frag=document.createDocumentFragment();$('#cbu').textContent=Cloud.slots()+' de '+MAXB+' livros na nuvem';
  bs.forEach(b=>{const k=userKey(b),st=Cloud.bookState(k),q=Cloud.bq[k];have.add(k);
    const r=elt('label','mi sel'),t=elt('span','clt'),sw=elt('span','swt'),i=document.createElement('input');
    t.append(elt('b','',cleanTitle(b.title)),elt('small','',(st?CB_ST[st]:'Só neste aparelho')+(reg[k]&&reg[k].z?' · '+kb(reg[k].z):'')+(q&&q.err?' · '+q.err:'')));
    i.type='checkbox';i.checked=!!st&&st!=='removing';sw.append(i,document.createElement('i'));r.append(t,sw);
    i.onchange=()=>{const res=Cloud.setBook(k,i.checked);if(!res.ok){i.checked=!i.checked;toast(res.msg,4200)}clRender()};frag.append(r)});
  const miss=Object.entries(reg).filter(([k])=>!have.has(k));   // na conta, mas não neste aparelho
  if(miss.length)frag.append(elt('h3','bt','Só na nuvem'));
  miss.forEach(([k,e])=>{const c=elt('article','pc'),r=elt('div','pr'),st=Cloud.bookState(k);
    c.append(elt('h3','w',cleanTitle(e.t||e.title||'Livro')),elt('p','src',(CB_ST[st]||'Na nuvem')+(e.z?' · '+kb(e.z):'')));
    if(st==='ok'){const d=elt('button','','Descarregar');d.onclick=()=>{closeSheets();Cloud.pullBook(k)};r.append(d)}
    const x=elt('button','',st==='removing'?'A remover…':'Remover da nuvem');if(st!=='removing')ask2(x,'Remover?',()=>{Cloud.setBook(k,false);clRender()});else x.disabled=true;r.append(x);c.append(r);frag.append(c)});
  if(!bs.length&&!miss.length)frag.append(elt('p','emp','Ainda não tens livros. Importa um PDF para o poderes guardar na nuvem.'));
  L.replaceChildren(frag)}
/* livros que existem na conta mas não neste aparelho (também aparecem na biblioteca) */
async function renderCloudList(){const L=$('#cloudlist');L.textContent='';if(!Cloud.user)return;
  const have=new Set((await all()).map(userKey)),miss=[...Cloud.cbooks].filter(([k])=>!have.has(k));if(!miss.length)return;
  L.append(elt('h3','bt','Na nuvem'));
  miss.forEach(([k,e])=>{const c=elt('article','pc');c.append(elt('h3','w',cleanTitle(e.t||e.title||'Livro')),elt('p','src',(e.n?e.n+' blocos':'Livro')+(e.z?' · '+kb(e.z):'')));
    if(e.st==='ok'){const r=elt('div','pr'),b=elt('button','','Descarregar livro');b.onclick=()=>Cloud.pullBook(k);r.append(b);c.append(r)}
    else c.append(elt('p','ctx','Envio ainda não concluído noutro aparelho.'));L.append(c)})}
