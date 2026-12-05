/* LPRead – Service worker (offline). Aumente V a cada nova versão. */
const V="lpread-v9",SHELL=["./", "index.html", "manifest.webmanifest", "css/app.css", "js/core/state.js", "js/storage/local-db.js", "js/library/library.js", "js/importer/structure.js","js/importer/pdf-import.js", "js/reader/reader.js", "js/reader/settings.js", "js/reader/annotations.js", "js/reader/navigation.js", "js/reader/image-viewer.js", "js/storage/backup.js","js/reader/toc.js","js/data/dict-pt.js","js/reader/dictionary.js","js/menu/menu.js","firebase/firebase-config.js","js/cloud/cloud.js", "js/main.js", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{
    const u=new URL(e.request.url);
    if((res.ok||res.type==="opaque")&&(u.origin===location.origin||u.hostname==="cdnjs.cloudflare.com")){const cp=res.clone();caches.open(V).then(c=>c.put(e.request,cp))}
    return res}).catch(()=>caches.match("index.html"))))});
