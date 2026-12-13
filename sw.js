/* LPRead – Service worker (offline). Aumente V a cada nova versão. O SDK do Firebase (gstatic) também fica em cache: a conta volta a abrir sem rede. */
const V="lpread-v21",SHELL=["./", "index.html", "manifest.webmanifest", "css/app.css", "data/dict-pt.txt", "icons/icon-192.png", "icons/icon-512.png", "js/core/state.js", "js/core/version.js", "js/core/net.js", "js/core/native.js", "js/core/guard.js", "js/core/nav.js", "js/ui/sheets.js", "js/ui/busy.js", "js/storage/model.js", "js/storage/local-db.js", "js/storage/userdata.js", "js/library/library.js", "js/library/home.js", "js/importer/structure.js", "js/importer/pdf-import.js", "js/reader/reader.js", "js/reader/settings.js", "js/reader/annotations.js", "js/reader/navigation.js", "js/reader/image-viewer.js", "js/storage/backup.js", "js/reader/toc.js", "js/reader/dictionary.js", "js/importer/intake.js", "js/importer/incoming.js", "js/core/updater.js", "js/menu/menu.js", "firebase/firebase-config.js", "js/cloud/books.js", "js/cloud/cloud.js", "js/cloud/account.js", "js/main.js"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const u=new URL(e.request.url),same=u.origin===location.origin;
  e.respondWith(fetch(e.request).then(res=>{
    if((res.ok||res.type==="opaque")&&(same||u.hostname==="cdnjs.cloudflare.com"||u.hostname==="www.gstatic.com")){const cp=res.clone();caches.open(V).then(c=>c.put(e.request,cp))}
    return res}).catch(()=>caches.match(e.request).then(r=>r||caches.match("index.html"))))});
