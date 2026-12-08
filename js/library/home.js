/* DMRead – Início: barra inferior (Vocabulário · Biblioteca · Trechos · Anotações). Só existe fora da leitura.
   Trechos e notas vêm do armazém de dados do utilizador: continuam aqui mesmo depois de apagar o PDF. */
const TABS=['voc','lib','pas','not'],same=(x,f)=>x.i===f.i&&x.a===f.a&&x.b===f.b&&x.s===f.s;
let tab='lib',notePend=null;
function showPane(n){tab=n;TABS.forEach(t=>{$('#p-'+t).hidden=t!==n;$('#nb-'+t).classList.toggle('on',t===n)});
  if(n==='voc')renderVoc();else if(n==='pas')renderPas();else if(n==='not')renderNot()}
TABS.forEach(t=>$('#nb-'+t).onclick=()=>{showPane(t);scrollTo(0,0)});
/* botão destrutivo em dois toques */
const ask2=(btn,label,fn)=>{const o=btn.textContent;let armed=false;btn.onclick=()=>{if(armed){fn();return}armed=true;btn.textContent=label;btn.classList.add('ask');
  setTimeout(()=>{if(btn.isConnected){armed=false;btn.textContent=o;btn.classList.remove('ask')}},3000)}};
function renderVoc(){const L=$('#vl2');L.textContent='';
  if(!S.vocab.length){L.append(elt('p','emp','Ainda não guardou nenhuma palavra. Toque numa palavra sublinhada ao ler e escolha Guardar.'));return}
  S.vocab.slice().reverse().forEach(v=>{const [df,sy]=(DENT.get(v.w)||v.d||'').split(' | '),c=elt('article','pc');
    c.append(elt('h3','w',v.w),elt('p','df',df||''));if(sy)c.append(elt('p','src','Sinónimo: '+sy));if(v.c)c.append(elt('p','ctx',v.c));
    const r=elt('div','pr'),x=elt('button','','Remover');ask2(x,'Remover?',()=>{S.vocab=S.vocab.filter(y=>y!==v);saveS();repaintAll();renderVoc()});r.append(x);c.append(r);L.append(c)})}
function passageCard(u,f,have,asNote){const c=elt('article','pc');
  if(asNote)c.append(elt('p','nt big',f.n));
  c.append(elt('blockquote','q','“'+f.s+'”'));if(!asNote&&f.n)c.append(elt('p','nt',f.n));
  c.append(elt('p','src','— '+cleanTitle(u.title)));
  const r=elt('div','pr');
  if(have&&!f.lost){const g=elt('button','','Ir ao livro');g.onclick=()=>openAt(u.key,f.i);r.append(g)}
  const n=elt('button','',f.n?'Editar nota':'Nota');n.onclick=()=>editNote(u.key,f);r.append(n);
  if(!asNote){const x=elt('button','','Remover');ask2(x,'Remover?',()=>editUser(u.key,w=>{w.fav=w.fav.filter(y=>!same(y,f))}).then(()=>showPane(tab)));r.append(x)}
  c.append(r);return c}
async function renderPas(){const L=$('#pl');L.textContent='';const g=await savedPassages();
  if(!g.length){L.append(elt('p','emp','Ainda não guardou nenhum trecho. Selecione um texto ao ler e toque em Favoritar.'));return}
  for(const {u,have,items} of g){L.append(elt('h3','bt',cleanTitle(u.title)+(have?'':' · PDF removido')));
    items.slice().sort((a,b)=>(a.i-b.i)||(a.a-b.a)).forEach(f=>L.append(passageCard(u,f,have,false)))}}
async function renderNot(){const L=$('#nl');L.textContent='';const g=await savedPassages();let n=0;
  for(const {u,have,items} of g)items.filter(f=>f.n).forEach(f=>{n++;L.append(passageCard(u,f,have,true))});
  if(!n)L.append(elt('p','emp','Ainda não tem anotações. Em Trechos, toque em Nota para escrever o que pensa de um trecho.'))}
async function openAt(key,i){const b=(await all()).find(x=>userKey(x)===key);if(!b){toast('Importe o PDF de novo para voltar ao texto.');return}
  b.pos=i;await put(b);await reopen(b)}
function editNote(key,f){notePend={key,f};$('#ntq').textContent='“'+f.s.slice(0,180)+(f.s.length>180?'…':'')+'”';$('#ntt').value=f.n||'';openSheet('#nt');setTimeout(()=>$('#ntt').focus(),260)}
$('#nts').onclick=async()=>{const p=notePend;if(!p)return;const txt=$('#ntt').value.trim();notePend=null;closeSheets();
  await editUser(p.key,u=>{const x=u.fav.find(y=>same(y,p.f));if(x){if(txt)x.n=txt;else delete x.n}});toast('Nota guardada');if(!$('#lib').hidden)showPane(tab)};
