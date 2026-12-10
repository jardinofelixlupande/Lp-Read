/* DMRead – Conta (opcional): painel simples, aviso discreto na biblioteca e livros que só existem na nuvem */
const ERRS=/^(Sem|Falha|Limite)/;
function accUi(){const u=Cloud.user;$('#ac-out').hidden=!!u;$('#ac-in').hidden=!u;
  if(u){const m=Cloud.msg||'';$('#acu').textContent=u.email;$('#acav').textContent=(u.email||'?')[0].toUpperCase();$('#acb').checked=!!S.cloudBooks;
    $('#acst').textContent=Cloud.busy?(m||'A sincronizar…'):(m||'Pronto');$('#acy').disabled=!!Cloud.busy;$('#acy').textContent=ERRS.test(m)?'Tentar novamente':'Sincronizar agora'}
  $('#acs').textContent=u?'':(Cloud.msg||'');$('#cb').hidden=!!u||!!S.cbHide||!Cloud.ok()}
const accBusy=on=>['aci','acc','acr'].forEach(i=>$('#'+i).disabled=on);
async function accDo(fn,okMsg){const m=$('#acm').value.trim(),p=$('#acp').value;accBusy(true);Cloud.msg='';accUi();
  try{await fn(m,p);Cloud.msg=okMsg||'';$('#acp').value=''}catch(e){Cloud.msg=authMsg(e)}accBusy(false);accUi()}
$('#aci').onclick=()=>accDo((m,p)=>Cloud.signIn(m,p));
$('#acc').onclick=()=>accDo((m,p)=>Cloud.signUp(m,p));
$('#acr').onclick=()=>{const m=$('#acm').value.trim();if(!m){Cloud.msg='Escreve o teu e-mail acima.';accUi();return}accDo(async()=>{await Cloud.reset(m)},'E-mail enviado para repor a palavra-passe.')};
$('#acy').onclick=()=>Cloud.sync();
$('#aco').onclick=async()=>{try{await Cloud.signOut();Cloud.msg=''}catch(e){Cloud.msg=authMsg(e)}accUi()};
$('#acb').onchange=()=>{S.cloudBooks=$('#acb').checked?1:0;saveS();if(S.cloudBooks)Cloud.sync()};
$('#mi-acc').onclick=()=>{Cloud.ui();openSheet('#ac')};
$('#cbo').onclick=()=>openSheet('#ac');$('#cbx').onclick=()=>{S.cbHide=1;saveS();$('#cb').hidden=true};
/* livros que existem na conta mas não neste aparelho */
async function renderCloudList(){const L=$('#cloudlist');L.textContent='';if(!Cloud.user)return;
  const us=await allUsers(),have=new Set((await all()).map(userKey)),miss=us.filter(u=>!have.has(u.key)&&((u.fav||[]).length||(u.pos||0)>0));if(!miss.length)return;
  L.append(elt('h3','bt','Na nuvem'));
  miss.forEach(u=>{const c=elt('article','pc'),pc=Math.round((u.pos||0)/Math.max(1,(u.n||1)-1)*100);
    c.append(elt('h3','w',cleanTitle(u.title)),elt('p','src',(u.fav||[]).length+' trecho(s) · leitura em '+pc+'%'));
    if(Cloud.cbooks.has(u.key)){const r=elt('div','pr'),b=elt('button','','Descarregar livro');b.onclick=()=>Cloud.pullBook(u.key);r.append(b);c.append(r)}
    else c.append(elt('p','ctx','Importa o mesmo PDF e tudo volta automaticamente.'));L.append(c)})}
