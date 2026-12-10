/* DMRead – Menu ⋮ (sumário, favoritos, backup, limite de livros) */
function openMenu(){$('#dwt').value=String(S.dw?1:0);$('#mi-toc').hidden=$('#mi-fav').hidden=$('#mi-mark').hidden=!cur;$('#mx').value=String(S.max);$('#mst').textContent='';Cloud.ui();incPing().then(t=>{$('#ver').textContent='DMRead '+APP.version+(APP.build?' · compilação '+APP.build:'')+' · '+t});
  $('#dst').textContent=DREADY?'Dicionário: '+DINFO.n+' palavras'+(DINFO.bad?' ('+DINFO.bad+' linhas ignoradas)':''):'Dicionário não carregado';openSheet('#mn')}
$('#mo').onclick=openMenu;$('#lmo').onclick=openMenu;
$('#mx').onchange=()=>{S.max=+$('#mx').value;saveS();toast('Limite guardado')};
$('#mi-toc').onclick=openToc;$('#mi-fav').onclick=()=>openSheet('#fs');
$('#mi-exp').onclick=async()=>{try{toast((await exportBackup())+' livro(s) exportado(s)')}catch(e){toast('Não foi possível exportar')}};
$('#bkf').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{toast('Importados: '+await importBackup(f))}catch(err){toast('Backup inválido')}};
$('#mi-mark').onclick=async()=>{if(!cur)return;const i=topIdx(),k=cur.blocks[i];cur.marks.push({i,s:((k&&k.t)||'').slice(0,90),t:Date.now()});try{await put(cur)}catch(e){}renderFav();closeSheets();toast('Marcador guardado')};
