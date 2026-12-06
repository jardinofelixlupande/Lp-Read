/* DMRead – Menu ⋮ (sumário, favoritos, backup, limite de livros) */
function openMenu(){$('#dwt').value=String(S.dw?1:0);$('#mi-toc').hidden=$('#mi-fav').hidden=!cur;$('#mx').value=String(S.max);$('#mst').textContent='';Cloud.ui();$('#dst').textContent=DREADY?'Dicionário: '+DINFO.n+' palavras'+(DINFO.bad?' ('+DINFO.bad+' linhas ignoradas)':''):'Dicionário não carregado';openSheet('#mn')}
$('#mo').onclick=openMenu;$('#lmo').onclick=openMenu;
$('#mx').onchange=()=>{S.max=+$('#mx').value;saveS();$('#mst').textContent='Limite guardado.'};
$('#mi-toc').onclick=openToc;$('#mi-fav').onclick=()=>openSheet('#fs');
$('#mi-exp').onclick=async()=>{try{$('#mst').textContent=(await exportBackup())+' livro(s) exportado(s).'}catch(e){$('#mst').textContent='Não foi possível exportar: '+e.message}};
$('#bkf').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{$('#mst').textContent='Importados: '+await importBackup(f)}catch(err){$('#mst').textContent='Backup inválido: '+err.message}};
