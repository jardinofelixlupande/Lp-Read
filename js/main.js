/* DMRead – Inicialização */
apply();renderLib().finally(()=>{try{Capacitor.Plugins.SplashScreen.hide({fadeOutDuration:180}).catch(()=>{})}catch(e){}});loadDict();
$("#cfgl").onclick=()=>openSheet("#sh");
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{if(S.theme==="auto")apply()});
/* margens do sistema: reavalia só no arranque e ao rodar o ecrã */
[100,400,1000,2500].forEach(t=>setTimeout(insets,t));
setTimeout(()=>{if(!lockInsets())setTimeout(()=>{insets();lockInsets()},3000)},2600);
const reInsets=()=>{INS.locked=false;setTimeout(()=>{insets();setTimeout(lockInsets,700)},400)};
addEventListener("orientationchange",reInsets);try{screen.orientation.addEventListener("change",reInsets)}catch(e){}
all().then(bs=>Promise.all(bs.map(putUser))).catch(()=>{});   // copia dados de livros antigos para o armazém de dados do utilizador
Cloud.init();
if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});
