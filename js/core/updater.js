/* DMRead – Atualizações.
   APK: pergunta ao GitHub Releases pela última versão; se houver, mostra um aviso que bloqueia a navegação até escolher.
   "Atualizar" abre o descarregamento do APK no navegador; instala-se por cima, sem apagar nada, desde que a assinatura seja a mesma (segredo KEYSTORE_B64).
   Navegador/PWA: avisa quando há versão nova e recarrega. */
const verParse=t=>{const m=/(\d+)\.(\d+)\.(\d+)(?:[-.](\d+))?/.exec(t||'');return m?[+m[1],+m[2],+m[3],+(m[4]||0)]:null};
const verNewer=(a,b)=>{for(let i=0;i<4;i++)if(a[i]!==b[i])return a[i]>b[i];return false};
let upInfo=null,upChecked=0;const Upd=isApp?Capacitor.registerPlugin('Updater'):null;
const upBack=()=>Nav.push('upd',upBack);   // o botão voltar do Android não fecha o aviso
function showUpdate(){const u=upInfo;$('#ups').textContent=u.web?'Há uma versão nova do DMRead.':'DMRead '+u.version+'. Instala-se por cima da versão atual; os teus dados não são apagados.';
  $('#upd').hidden=false;if(!Nav.has('upd'))Nav.push('upd',upBack)}
const miLabel=t=>{const e=$('#mi-upd');if(!e)return;e.textContent=t;clearTimeout(miLabel.t);miLabel.t=setTimeout(()=>e.textContent='Procurar atualizações',3500)};
async function checkUpdate(manual){
  if(!isApp){if(manual)miLabel('Só disponível no APK');return}
  if(manual)miLabel('A procurar…');
  try{const r=await fetchT('https://api.github.com/repos/'+APP.repo+'/releases/latest',{headers:{Accept:'application/vnd.github+json'}},10000);
    if(r.status===404){if(manual)miLabel('Sem versões publicadas');return}
    if(!r.ok)throw Object.assign(new Error('http '+r.status),{code:'http'});
    const j=await r.json(),v=verParse(j.tag_name),me=[...verParse(APP.version).slice(0,3),APP.build],a=(j.assets||[]).find(x=>/\.apk$/i.test(x.name));
    if(!v||!a||!verNewer(v,me)){if(manual)miLabel('Já tens a versão mais recente');return}
    upInfo={version:v.slice(0,3).join('.'),url:a.browser_download_url,page:j.html_url};if(manual)closeSheets();showUpdate()}
  catch(e){console.error(e);if(manual)miLabel(netErr(e)+' Tenta de novo')}}
function doUpdate(){if(!upInfo)return;if(upInfo.web){location.reload();return}
  const go=()=>{location.href=upInfo.url};try{Upd.openUrl({url:upInfo.url}).catch(go)}catch(e){go()}
  toast('A transferir… Abre o ficheiro quando terminar.',4500)}
$('#upg').onclick=doUpdate;$('#upl').onclick=()=>{$('#upd').hidden=true;Nav.pop('upd')};
$('#mi-upd').onclick=()=>checkUpdate(true);
