/* DMRead – Janela de progresso e de erro (importação e ligações): diz sempre o que se passa e permite cancelar ou tentar de novo */
const Busy={cancelled:false,retry:null,
  show(t,s,{cancel=false}={}){this.cancelled=false;this.retry=null;$('#bzt').textContent=t;$('#bzs').textContent=s||'';$('#bzb').style.width='0%';
    $('#bzsp').hidden=false;$('#bzp').hidden=false;$('#bzr').hidden=true;$('#bzx').hidden=!cancel;$('#bzx').textContent='Cancelar';$('#bz').hidden=false;
    if(!Nav.has('busy'))Nav.push('busy',()=>{Busy.cancelled=true;$('#bz').hidden=true})},
  progress(f,s){$('#bzb').style.width=Math.round(f*100)+'%';if(s)$('#bzs').textContent=s},
  fail(m,{retry}={}){this.retry=retry||null;$('#bzt').textContent='Não foi possível concluir';$('#bzs').textContent=m;$('#bzsp').hidden=true;$('#bzp').hidden=true;
    $('#bzr').hidden=!retry;$('#bzx').hidden=false;$('#bzx').textContent='Fechar';$('#bz').hidden=false;if(!Nav.has('busy'))Nav.push('busy',()=>{$('#bz').hidden=true})},
  hide(){$('#bz').hidden=true;Nav.pop('busy')}};
$('#bzx').onclick=()=>{Busy.cancelled=true;Busy.hide()};
$('#bzr').onclick=()=>{const r=Busy.retry;Busy.hide();if(r)r()};
