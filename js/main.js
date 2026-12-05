/* LPRead – Inicialização */
apply();renderLib();
$('#cfgl').onclick=()=>openSheet('#sh');
Cloud.init();
if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});
