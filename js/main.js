/* DMRead – Inicialização */
apply();renderLib().finally(()=>{try{Capacitor.Plugins.SplashScreen.hide({fadeOutDuration:180}).catch(()=>{})}catch(e){}});loadDict();
$("#cfgl").onclick=()=>openSheet("#sh");
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{if(S.theme==="auto")apply()});
/* margens do sistema: reavalia só no arranque e ao rodar o ecrã */
[100,400,1000,2500].forEach(t=>setTimeout(insets,t));
setTimeout(()=>{if(!lockInsets())setTimeout(()=>{insets();lockInsets()},3000)},2600);
const reInsets=()=>{INS.locked=false;setTimeout(()=>{insets();setTimeout(lockInsets,700)},400)};
addEventListener("orientationchange",reInsets);try{screen.orientation.addEventListener("change",reInsets)}catch(e){}
/* livros antigos: cria o registo de dados do utilizador só onde ainda não existe */
Promise.all([all(),allUsers()]).then(([bs,us])=>{const k=new Set(us.map(u=>u.key));return Promise.all(bs.filter(b=>!k.has(userKey(b))).map(putUser))}).catch(()=>{});
Cloud.init();
/* atualizações: no APK pergunta ao GitHub; no navegador deteta o novo service worker */
setTimeout(()=>{upChecked=Date.now();checkUpdate(false)},3500);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&Date.now()-upChecked>1800000){upChecked=Date.now();checkUpdate(false)}});
if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").then(reg=>{reg.addEventListener("updatefound",()=>{const w=reg.installing;
  if(w)w.addEventListener("statechange",()=>{if(w.state==="installed"&&navigator.serviceWorker.controller&&!isApp){upInfo={web:true,mandatory:false};showUpdate()}})})}).catch(()=>{});
