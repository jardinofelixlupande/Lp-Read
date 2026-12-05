/* LPRead – Visualizador de imagem com zoom */
const z={s:1,x:0,y:0},pts=new Map();let d0=1,s0=1;
const imT=()=>{$('#im').style.transform='translate('+z.x+'px,'+z.y+'px) scale('+z.s+')'};
function resetZ(){z.s=1;z.x=z.y=0;imT()}
const bxe=$('#bx');
bxe.onpointerdown=e=>{bxe.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){const a=[...pts.values()];d0=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])||1;s0=z.s}};
bxe.onpointermove=e=>{if(!pts.has(e.pointerId))return;const p=pts.get(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){const a=[...pts.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),ns=Math.min(10,Math.max(1,s0*d/d0)),
    r=bxe.getBoundingClientRect(),px=(a[0][0]+a[1][0])/2-r.left,py=(a[0][1]+a[1][1])/2-r.top;
    z.x=px-(px-z.x)*ns/z.s;z.y=py-(py-z.y)*ns/z.s;z.s=ns}
  else{z.x+=e.clientX-p[0];z.y+=e.clientY-p[1]}imT()};
bxe.onpointerup=bxe.onpointercancel=e=>{pts.delete(e.pointerId)};
