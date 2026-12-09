/* DMRead – Conta e sincronização (opcional): painel, aviso na biblioteca e livros que só existem na nuvem */
function accUi(){const u=Cloud.user;$('#ac-out').hidden=!!u;$('#ac-in').hidden=!u;
  if(u){$('#acu').textContent='Ligado como '+u.email+'. Os seus trechos, notas, marcadores, posição de leitura e vocabulário sincronizam automaticamente.';$('#acb').checked=!!S.cloudBooks}
  $('#acs').textContent=Cloud.msg||'';$('#cb').hidden=!!u||!!S.cbHide||!Cloud.ok()}
const accBusy=on=>['aci','acc','acr','acy','aco'].forEach(i=>$('#'+i).disabled=on);
async function accDo(fn,okMsg){const m=$('#acm').value.trim(),p=$('#acp').value;accBusy(true);Cloud.msg='A ligar…';accUi();
  try{await fn(m,p);Cloud.msg=okMsg||'';$('#acp').value=''}catch(e){Cloud.msg=authMsg(e)}accBusy(false);accUi()}
$('#aci').onclick=()=>accDo((m,p)=>Cloud.signIn(m,p));
$('#acc').onclick=()=>accDo((m,p)=>Cloud.signUp(m,p),'Conta criada. A sincronizar…');
$('#acr').onclick=()=>{const m=$('#acm').value.trim();if(!m){Cloud.msg='Escreva o seu e-mail acima e toque de novo.';accUi();return}
  accDo(async()=>{await Cloud.reset(m)},'Enviámos um e-mail para repor a palavra-passe (veja também o spam).')};
$('#acy').onclick=()=>Cloud.sync(true);
$('#aco').onclick=async()=>{try{await Cloud.signOut();Cloud.msg='Sessão terminada. Os dados continuam neste aparelho.'}catch(e){Cloud.msg=authMsg(e)}accUi()};
$('#acb').onchange=()=>{S.cloudBooks=$('#acb').checked?1:0;saveS();if(S.cloudBooks){toast('Os livros novos vão também para a nuvem.');Cloud.sync()}};
$('#mi-acc').onclick=()=>{Cloud.ui();openSheet('#ac')};
$('#cbo').onclick=()=>openSheet('#ac');$('#cbx').onclick=()=>{S.cbHide=1;saveS();$('#cb').hidden=true};
/* livros que existem na conta mas não neste aparelho */
async function renderCloudList(){const L=$('#cloudlist');L.textContent='';if(!Cloud.user)return;
  const us=await allUsers(),have=new Set((await all()).map(userKey)),miss=us.filter(u=>!have.has(u.key)&&((u.fav||[]).length||(u.pos||0)>0));if(!miss.length)return;
  L.append(elt('h3','bt','Na nuvem · sem o PDF neste aparelho'));
  miss.forEach(u=>{const c=elt('article','pc'),pc=Math.round((u.pos||0)/Math.max(1,(u.n||1)-1)*100);
    c.append(elt('h3','w',cleanTitle(u.title)),elt('p','src',(u.fav||[]).length+' trecho(s) · leitura em '+pc+'%'));
    if(Cloud.cbooks.has(u.key)){const r=elt('div','pr'),b=elt('button','','Descarregar livro');b.onclick=()=>Cloud.pullBook(u.key);r.append(b);c.append(r)}
    else c.append(elt('p','ctx','Importe o mesmo PDF e tudo volta automaticamente.'));L.append(c)})}
