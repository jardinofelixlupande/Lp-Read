/* LPRead – Visualizador de imagem: ajustado ao ecrã, pinça, duplo toque e limites (não se perde) */
const z={s:1,x:0,y:0},pts=new Map();let d0=1,s0=1,lastTap=0;
const bxe=$('#bx'),imv=$('#im');
const imT=()=>{const W=bxe.clientWidth,H=bxe.clientHeight,mx=Math.max(0,(imv.offsetWidth*z.s-W)/2),my=Math.max(0,(imv.offsetHeight*z.s-H)/2);
  z.x=Math.min(mx,Math.max(-mx,z.x));z.y=Math.min(my,Math.max(-my,z.y));imv.style.transform='translate('+z.x+'px,'+z.y+'px) scale('+z.s+')'};
function resetZ(){z.s=1;z.x=z.y=0;imT()}
function zoomAt(ns,px,py){ns=Math.min(8,Math.max(1,ns));const r=bxe.getBoundingClientRect(),cx=px-r.left-r.width/2,cy=py-r.top-r.height/2;
  z.x=cx-(cx-z.x)*ns/z.s;z.y=cy-(cy-z.y)*ns/z.s;z.s=ns;imT()}
function toggleZoom(){const r=bxe.getBoundingClientRect();z.s>1.2?resetZ():zoomAt(2.5,r.left+r.width/2,r.top+r.height/2)}
bxe.onpointerdown=e=>{bxe.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){const a=[...pts.values()];d0=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])||1;s0=z.s}
  else if(Date.now()-lastTap<300){zoomAt(z.s>1.2?1:2.5,e.clientX,e.clientY);lastTap=0}else lastTap=Date.now()};
bxe.onpointermove=e=>{const p=pts.get(e.pointerId);if(!p)return;pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){const a=[...pts.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);zoomAt(s0*d/d0,(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2)}
  else if(z.s>1){z.x+=e.clientX-p[0];z.y+=e.clientY-p[1];imT()}};
bxe.onpointerup=bxe.onpointercancel=e=>{pts.delete(e.pointerId)};
