/* LPRead – Painéis e configurações de leitura */
/* configurações */
const closeSheets=()=>{document.querySelectorAll('#sh,#fs,#ss,#mn,#ts,#wd,#vc').forEach(s=>s.hidden=true);document.documentElement.classList.remove('sh')};
const openSheet=id=>{closeSheets();$(id).hidden=false;document.documentElement.classList.add('sh')};
$('#aa').onclick=()=>openSheet('#sh');$('#fa').onclick=()=>openSheet('#fs');
$('#sb').onclick=()=>{openSheet('#ss');$('#q').focus()};
document.querySelectorAll('.cl').forEach(b=>b.onclick=closeSheets);
document.querySelectorAll('#th button').forEach(b=>b.onclick=()=>{S.theme=b.dataset.t;S.bg='';saveS();apply()});
const bind=(id,k,n)=>$(id).oninput=e=>{const i=cur&&topIdx();S[k]=n?+e.target.value:e.target.value;saveS();apply();if(cur)goTo(i)};
document.querySelectorAll('#md button').forEach(b=>b.onclick=()=>{const i=cur&&topIdx();S.mode=b.dataset.m;saveS();apply();if(cur)goTo(i)});
addEventListener('resize',()=>{if(cur)goTo(topIdx())});
bind('#ff','ff');bind('#sz','sz',1);bind('#lh','lh',1);bind('#mr','mr',1);bind('#bgc','bg');
$('#bgr').onclick=()=>{S.bg='';saveS();apply()};
$('#zm').onclick=()=>{if(z.s>1.2)resetZ();else{const r=$('#bx').getBoundingClientRect();z.s=3;z.x=-r.width;z.y=-r.height;imT()}};
$('#ic').onclick=()=>$('#iv').hidden=true;
