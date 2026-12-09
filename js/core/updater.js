/* DMRead – Atualizações.
   APK: procura a última versão publicada (GitHub Releases), mostra um aviso persistente e instala POR CIMA, sem apagar livros nem dados.
   Navegador/PWA: avisa quando há versão nova e recarrega. Requer o mesmo certificado de assinatura em todas as versões (segredo KEYSTORE_B64). */
const verParse=t=>{const m=/(\d+)\.(\d+)\.(\d+)(?:[-.](\d+))?/.exec(t||'');return m?[+m[1],+m[2],+m[3],+(m[4]||0)]:null};
const verNewer=(a,b)=>{for(let i=0;i<4;i++)if(a[i]!==b[i])return a[i]>b[i];return false};
let upInfo=null,upChecked=0;const Upd=isApp?Capacitor.registerPlugin('Updater'):null;
const upBack=()=>{if(upInfo&&upInfo.mandatory)Nav.push('upd',upBack);else $('#upd').hidden=true};
function showUpdate(){const u=upInfo;$('#upt').textContent='Nova versão disponível';
  $('#ups').textContent=u.web?'Há uma versão nova do DMRead. Toque em Atualizar para a carregar.':'DMRead '+u.version+(u.notes?'\n\n'+u.notes.slice(0,320):'')+'\n\nOs seus livros, trechos e notas não são apagados.';
  $('#ups').style.whiteSpace='pre-line';const g=$('#upg');g.disabled=false;g.textContent='Atualizar agora';$('#upl').hidden=!!u.mandatory;$('#upw').hidden=true;$('#upp').hidden=true;$('#upd').hidden=false;
  if(!Nav.has('upd'))Nav.push('upd',upBack)}
async function checkUpdate(manual){
  if(!isApp){if(manual)toast('A procura de atualizações é feita no APK.');return}
  if(!navigator.onLine){if(manual)toast('Sem ligação à internet.');return}
  try{const r=await fetchT('https://api.github.com/repos/'+APP.repo+'/releases/latest',{headers:{Accept:'application/vnd.github+json'}},10000);
    if(r.status===404){if(manual)toast('Ainda não há versões publicadas.');return}
    if(!r.ok)throw Object.assign(new Error('http'),{code:'http'});
    const j=await r.json(),v=verParse(j.tag_name),me=[...verParse(APP.version).slice(0,3),APP.build],a=(j.assets||[]).find(x=>/\.apk$/i.test(x.name));
    if(!v||!a||!verNewer(v,me)){if(manual)toast('Já tem a versão mais recente.');return}
    const mand=/\[obrigat[oó]ria\]/i.test(j.body||'');
    upInfo={version:v.slice(0,3).join('.'),url:a.browser_download_url,page:j.html_url,notes:(j.body||'').replace(/\[obrigat[oó]ria\]/ig,'').trim(),mandatory:mand};showUpdate()}
  catch(e){if(manual)toast(netErr(e)+' Tente de novo.')}}
async function doUpdate(){if(!upInfo)return;if(upInfo.web){location.reload();return}
  const g=$('#upg');g.disabled=true;$('#upw').hidden=true;
  try{const ci=await Upd.canInstall();
    if(!ci.ok){$('#ups').textContent='Para instalar, o Android precisa da sua permissão. Na janela que vai abrir, ative «Permitir desta fonte» para o DMRead e volte a este ecrã.';g.disabled=false;g.textContent='Já permiti, continuar';await Upd.openInstallSettings();return}
    $('#upp').hidden=false;$('#upb').style.width='0%';$('#ups').textContent='A transferir… 0%';
    const h=await Upd.addListener('progress',p=>{const f=p.total>0?p.received/p.total:0;$('#upb').style.width=Math.round(f*100)+'%';$('#ups').textContent='A transferir… '+Math.round(f*100)+'%'});
    let r;try{r=await Upd.download({url:upInfo.url})}finally{h.remove()}
    $('#ups').textContent='A abrir o instalador. Confirme a atualização no ecrã do Android.';await Upd.install({path:r.path});g.disabled=false;g.textContent='Instalar de novo'}
  catch(e){console.error(e);$('#upp').hidden=true;g.disabled=false;g.textContent='Tentar de novo';$('#upw').hidden=false;
    $('#ups').textContent=(!navigator.onLine?'Sem ligação à internet.':'Não foi possível transferir ou instalar a atualização ('+((e&&e.message)||'erro')+').')+' Pode tentar de novo ou abrir a página de transferência.'}}
$('#upg').onclick=doUpdate;$('#upl').onclick=()=>{$('#upd').hidden=true;Nav.pop('upd')};
$('#upw').onclick=()=>{try{Upd.openUrl({url:upInfo.page})}catch(e){}};
$('#mi-upd').onclick=()=>checkUpdate(true);
